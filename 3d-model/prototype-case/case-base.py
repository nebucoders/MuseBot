import cadquery as cq
from cadquery import exporters
import os, zipfile, math, json, shutil

# Recreates the case base (V26). Run: pip install cadquery, then python case-base.py
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'output')
os.makedirs(OUT_DIR, exist_ok=True)

# Units: millimeters
L = 240.0          # 9.45 in
W = 168.0          # 6.61 in
BASE_H = 45.0
WALL = 2.0         # minimal material thickness
BOTTOM = 2.0
REAR_CORNER_R = 6.0
FRONT_CORNER_R = 50.8  # 2-inch curved front nose

DOME_H = 50.7      # V24: +0.5 in / +12.7 mm taller lid for speaker clearance      # slightly lower than V6 for minimal appearance
DOME_SIDE_H = 9.0
ROOF = 2.0

PI_L, PI_W, PI_H = 85.09, 55.88, 17.0
ARD_L, ARD_W = 68.6, 53.4
CAM_H, CAM_W, CAM_D = 71.15, 31.3, 25.95

WHEEL_R = 31.0          # 62 mm reference wheel
WHEEL_THICK = 20.0
WHEEL_X = 82.0
WHEEL_Z = 23.0
wheel_y_center = W/2 - WALL - (WHEEL_THICK/2) - 2.0

# ---------- helper geometry ----------
def box_center(x, y, z, dx, dy, dz):
    return cq.Workplane('XY').box(dx, dy, dz, centered=(True, True, True)).translate((x, y, z))

def box_bottom(x, y, z0, dx, dy, dz):
    return cq.Workplane('XY').box(dx, dy, dz, centered=(True, True, False)).translate((x, y, z0))

def cyl_z(x, y, z0, r, h):
    return cq.Workplane('XY').circle(r).extrude(h).translate((x, y, z0))

def cyl_y(y0, x, z, r, length):
    return cq.Workplane('XZ').center(x, z).circle(r).extrude(length).translate((0, y0, 0))

def cyl_x(x0, y, z, r, length):
    # cylinder whose axis runs along X, starting at x0 and extruding +X
    return cq.Workplane('YZ').center(y, z).circle(r).extrude(length).translate((x0, 0, 0))

def rounded_slot_z(x, y, z0, length, width, height):
    r = width/2
    slot = box_center(x, y, z0 + height/2, max(0.1, length-width), width, height)
    slot = slot.union(cyl_z(x-(length-width)/2, y, z0, r, height))
    slot = slot.union(cyl_z(x+(length-width)/2, y, z0, r, height))
    return slot

def rounded_slot_z_y_long(x, y, z0, length_y, width_x, height):
    # vertical through-slot elongated along Y, used for caster universal slots
    r = width_x/2
    slot = box_center(x, y, z0 + height/2, width_x, max(0.1, length_y-width_x), height)
    slot = slot.union(cyl_z(x, y-(length_y-width_x)/2, z0, r, height))
    slot = slot.union(cyl_z(x, y+(length_y-width_x)/2, z0, r, height))
    return slot

def rounded_front_points(length, width, front_r, rear_r=0.0, n=36):
    L2, W2 = length/2, width/2
    fr = min(front_r, min(length*0.42, width/2 - 1.0))
    rr = max(0.0, min(rear_r, width/2 - 1.0, length/5))
    pts = []
    if rr > 0:
        pts.append((L2-rr, -W2))
        cx, cy = L2-rr, -W2+rr
        for i in range(1, n//4 + 1):
            a = -math.pi/2 + (math.pi/2) * i/(n//4)
            pts.append((cx + rr*math.cos(a), cy + rr*math.sin(a)))
        pts.append((L2, W2-rr))
        cx, cy = L2-rr, W2-rr
        for i in range(1, n//4 + 1):
            a = 0 + (math.pi/2) * i/(n//4)
            pts.append((cx + rr*math.cos(a), cy + rr*math.sin(a)))
    else:
        pts.append((L2, -W2))
        pts.append((L2, W2))
    pts.append((-L2 + fr, W2))
    cx, cy = -L2 + fr, W2 - fr
    for i in range(1, n + 1):
        a = math.pi/2 + (math.pi/2) * i/n
        pts.append((cx + fr*math.cos(a), cy + fr*math.sin(a)))
    pts.append((-L2, -W2 + fr))
    cx, cy = -L2 + fr, -W2 + fr
    for i in range(1, n + 1):
        a = math.pi + (math.pi/2) * i/n
        pts.append((cx + fr*math.cos(a), cy + fr*math.sin(a)))
    return pts

def rounded_front_prism(length, width, front_r, height, z0=0.0, rear_r=0.0):
    pts = rounded_front_points(length, width, front_r, rear_r=rear_r)
    return cq.Workplane('XY').polyline(pts).close().extrude(height).translate((0, 0, z0))

def arched_prism(length, width, side_h, dome_h, segments=72):
    pts = [(-width/2, 0), (width/2, 0), (width/2, side_h)]
    for i in range(1, segments + 1):
        y = width/2 - (width * i / segments)
        z = side_h + (dome_h - side_h) * math.sqrt(max(0, 1 - (y / (width/2))**2))
        pts.append((y, z))
    pts.append((-width/2, 0))
    return cq.Workplane('YZ').polyline(pts).close().extrude(length).translate((-length/2, 0, 0))

# ---------- BASE SHELL ----------
base_outer = rounded_front_prism(L, W, FRONT_CORNER_R, BASE_H, 0, rear_r=REAR_CORNER_R)
base_inner = rounded_front_prism(L - 2*WALL, W - 2*WALL, FRONT_CORNER_R - WALL, BASE_H + 12, BOTTOM, rear_r=max(0, REAR_CORNER_R - WALL))
base = base_outer.cut(base_inner)

# Lid seating rim/receiver inside the shell
rim_h, rim_w = 3.0, 2.0
rim_z = BASE_H - rim_h
base = base.union(box_bottom(0, W/2 - WALL - rim_w/2, rim_z, L - 2*WALL - 6, rim_w, rim_h))
base = base.union(box_bottom(0, -W/2 + WALL + rim_w/2, rim_z, L - 2*WALL - 6, rim_w, rim_h))
base = base.union(box_bottom(L/2 - WALL - rim_w/2, 0, rim_z, rim_w, W - 2*WALL - 6, rim_h))
base = base.union(box_bottom(-L/2 + WALL + rim_w/2, 0, rim_z, rim_w, W - 2*WALL - 2*FRONT_CORNER_R, rim_h))

# Lid attachment posts
# Front lid screw posts remain near the rounded nose.
# Rear lid screw posts are restored near the rear wheel tray area, but moved just inside
# enough to sit fully on the solid motor tray instead of being clipped by the wheel well.
post_positions = [(-96, -68), (-96, 68), (110, -48), (110, 48)]
for x, y in post_positions:
    base = base.union(cyl_z(x, y, BOTTOM, 4.5, BASE_H - BOTTOM - 4))
    base = base.cut(cyl_z(x, y, BOTTOM-1, 1.55, BASE_H + 4))

# ---------- REAR INTERNAL WHEEL WELLS ----------
# Wheel openings are side windows; motor mounts are now SOLID trays added after cutting.
for sign in (-1, 1):
    yc = sign * wheel_y_center
    side_y = sign * (W/2)
    # Circular/arched wheel aperture through the side wall only
    if sign > 0:
        base = base.cut(cyl_y(W/2 - 31, WHEEL_X, WHEEL_Z, WHEEL_R + 3.8, 44))
        base = base.cut(box_center(WHEEL_X, W/2 - 1.0, WHEEL_Z - 1, 76, 8, 62))
    else:
        base = base.cut(cyl_y(-W/2 - 13, WHEEL_X, WHEEL_Z, WHEEL_R + 3.8, 44))
        base = base.cut(box_center(WHEEL_X, -W/2 + 1.0, WHEEL_Z - 1, 76, 8, 62))
    # Clearance below wheel
    base = base.cut(box_center(WHEEL_X, yc, -2.5, 76, WHEEL_THICK + 10, 12))

# SOLID motor trays and strap-slot bases with LOW motor-bay lips for easier motor insertion
for sign in (-1, 1):
    plate_y = sign * 42.0
    # A reinforced flat raised bed on the floor for each DC motor/bracket
    base = base.union(box_bottom(WHEEL_X, plate_y, BOTTOM, 82, 34, 5.2))
    # Longitudinal side lips so the motor/bracket does not slide sideways
    base = base.union(box_bottom(WHEEL_X, plate_y + sign*18.0, BOTTOM, 82, 2.4, 5.5))
    base = base.union(box_bottom(WHEEL_X, plate_y - sign*18.0, BOTTOM, 82, 2.4, 5.5))
    # Rear end stop / bumper for motor alignment
    base = base.union(box_bottom(WHEEL_X + 39.0, plate_y, BOTTOM, 2.5, 34, 6.0))
    # 3 strap slots through the tray + floor; no axle holes.
    for dx in (-26, 0, 26):
        base = base.cut(rounded_slot_z(WHEEL_X + dx, plate_y, -1, 19, 5.2, 12))
    # V23: drain/clearance groove removed so the rear motor floor stays filled and continuous.

    # V23 FIX: reinforce the gap between the raised motor tray and the wheel-bay wall.
    # The viewer showed a weak-looking air gap here. These ribs are added AFTER the wheel
    # well cuts, so they become fused solids instead of being removed by the aperture cut.
    # 1) Long inner wheel-bay rib: joins the outside edge of each motor tray to the wheel well.
    inner_wall_y = sign * 60.4
    base = base.union(box_bottom(WHEEL_X, inner_wall_y, BOTTOM, 82, 3.2, 6.5))
    # 2) Front/rear bridge webs: tie the tray/rib into the outer side-wall region while staying
    # outside the reference wheel circle, so wheel clearance is preserved.
    for rib_x in (WHEEL_X - 42.0, WHEEL_X + 38.0):
        base = base.union(box_bottom(rib_x, sign * 71.0, BOTTOM, 5.0, 24.0, 6.5))
    # 3) Low triangular-like gusset blocks at tray ends. These spread load from motor vibration
    # into the floor and prevent the wheel-bay lip from acting like a thin cantilever.
    for rib_x in (WHEEL_X - 35.0, WHEEL_X + 35.0):
        base = base.union(box_bottom(rib_x, sign * 53.5, BOTTOM, 12.0, 8.0, 5.0))


# ---------- V23 FLOOR-FILL CLEANUP ----------
# Fill the open-looking floor gaps around each rear DC motor tray, while preserving
# only the strap/zip-tie slots. This stays inside the same 256 mm bed-safe footprint.
for sign in (-1, 1):
    plate_y = sign * 42.0
    # Slightly wider continuous motor floor pad, fused to original tray.
    base = base.union(box_bottom(WHEEL_X, plate_y, BOTTOM, 82.0, 36.0, 4.2))
    # Fill the center-side empty floor edge beside the tray, without entering the wheel cavity.
    base = base.union(box_bottom(WHEEL_X, plate_y - sign*20.0, BOTTOM, 82.0, 3.2, 4.5))
    # Re-cut the motor strap slots through all added floor material.
    for dx in (-26, 0, 26):
        base = base.cut(rounded_slot_z(WHEEL_X + dx, plate_y, -1, 19.5, 5.4, 14.0))

# Extra local solid bosses around the restored rear lid screw posts.
# They are re-added after the motor tray strap slots, so the screw bosses stay visible.
# Position is just inside the wheel-well line and away from the strap slots.
for x, y in [(110, -48), (110, 48)]:
    base = base.union(cyl_z(x, y, BOTTOM, 5.0, BASE_H - BOTTOM - 6))
    base = base.cut(cyl_z(x, y, BOTTOM-1, 1.55, BASE_H + 4))

# Rear cable / motor access window, smaller than V6
base = base.cut(box_center(L/2 - 1.2, 0, 27, 6, 34, 14))

# ---------- FRONT SWIVEL CASTER MOUNT ----------
# Solid universal plate under the rounded nose area (fixes hollow caster problem)
caster_x, caster_y = -96.0, 0.0
# 6mm reinforced pad on the inside bottom where caster screws go through
# V26 LOCK-IN: shrink caster reinforcement plate so it does not protrude beyond the rounded front nose
base = base.union(box_bottom(caster_x, caster_y, BOTTOM, 48, 54, 6.0))
# underside boss pads around the screw slots
for sx in (-16, 16):
    for sy in (-17, 17):
        base = base.union(cyl_z(caster_x + sx, caster_y + sy, BOTTOM, 5.2, 6.2))
# universal M3-ish caster slots through the plate; elongated because caster hole pattern is unknown
for sx in (-16, 16):
    for sy in (-17, 17):
        base = base.cut(rounded_slot_z(caster_x + sx, caster_y + sy, -1, 14, 3.4, 14))
# Marked center relief / pilot hole, not a huge hollow opening
base = base.cut(cyl_z(caster_x, caster_y, -1, 2.0, 14))

# 8-line-sensor mounting support under/front area.
# No large hollow window here: the sensor board should mount UNDER the chassis facing the floor.
# Only a small cable passthrough + screw holes are provided so the front caster plate remains solid.
base = base.cut(box_center(-116, 0, 2.0, 13, 9, 8))
for x in (-116, -100):
    for y in (-31, 31):
        base = base.cut(cyl_z(x, y, -1, 1.8, 8))

# Switch and cable exits
base = base.cut(box_center(-10, -W/2 + 1.2, 28, 18, 6, 12))
base = base.cut(box_center(18, W/2 - 1.2, 28, 28, 6, 14))

# Minimal side vents away from wheel wells
for x in (-82, -58, -34, -10, 14, 38):
    base = base.cut(box_center(x, -W/2 + 1.2, 37, 14, 6, 3.5))
    base = base.cut(box_center(x, W/2 - 1.2, 37, 14, 6, 3.5))

# ---------- INTERNAL COMPONENT MOUNTS ----------
# Pi and Arduino mounts toward top/front of interior, power stays bottom/rear area.
pi_center = (-48, -30)
for dx in (-29, 29):
    for dy in (-24.5, 24.5):
        x, y = pi_center[0]+dx, pi_center[1]+dy
        base = base.union(cyl_z(x, y, BOTTOM, 3.2, 7.5))
        base = base.cut(cyl_z(x, y, BOTTOM-1, 1.35, 12))
base = base.union(box_bottom(pi_center[0], pi_center[1], BOTTOM, PI_L+3, PI_W+3, 0.9))
# V23 structural cleanup: removed shallow Pi tray pocket cut so standoffs remain fused to floor

ard_center = (-48, 36)
for dx in (-26, 26):
    for dy in (-20, 20):
        x, y = ard_center[0]+dx, ard_center[1]+dy
        base = base.union(cyl_z(x, y, BOTTOM, 3.2, 7.5))
        base = base.cut(cyl_z(x, y, BOTTOM-1, 1.45, 12))
base = base.union(box_bottom(ard_center[0], ard_center[1], BOTTOM, ARD_L+3, ARD_W+3, 0.9))
# V23 structural cleanup: removed shallow Arduino tray pocket cut so standoffs remain fused to floor

# TB6612FNG mount
for x, y in [(38, -12), (38, 12), (72, -12), (72, 12)]:
    base = base.union(cyl_z(x, y, BOTTOM, 2.5, 6))
    base = base.cut(cyl_z(x, y, BOTTOM-1, 1.1, 10))
base = base.union(box_bottom(55, 0, BOTTOM, 44, 32, 0.9))
# V23 structural cleanup: removed shallow motor-driver tray pocket cut so standoffs remain fused to floor

# Bottom power bays: powerbank + 3 LiPo holder bay guides.
bay_wall_h, bay_wall_t = 5.8, 1.6
for bx, by, bL, bW in [(58, -31, 88, 32), (58, 30, 68, 30)]:
    base = base.union(box_bottom(bx, by - bW/2, BOTTOM, bL, bay_wall_t, bay_wall_h))
    base = base.union(box_bottom(bx, by + bW/2, BOTTOM, bL, bay_wall_t, bay_wall_h))
    base = base.union(box_bottom(bx - bL/2, by, BOTTOM, bay_wall_t, bW, bay_wall_h))
    base = base.union(box_bottom(bx + bL/2, by, BOTTOM, bay_wall_t, bW, bay_wall_h))
for x, y in [(26, -31), (61, -31), (96, -31), (42, 30), (78, 30)]:
    base = base.cut(rounded_slot_z(x, y, -1, 28, 4, 8))


# ---------- EXPORT BASE ONLY FOR V24 FAST REGEN ----------
base_stl = os.path.join(OUT_DIR, 'case-base.stl')
base_step = os.path.join(OUT_DIR, 'case-base.step')
exporters.export(base, base_stl, tolerance=0.15, angularTolerance=0.15)
exporters.export(base, base_step)
print(base_stl)
