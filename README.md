<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/logo-dark.png">
    <img src="images/logo.png" alt="MuseBot AI" width="560">
  </picture>
</h1>

<p align="center">A museum guide robot that drives to each exhibit, explains it out loud and answers visitors' spoken questions.</p>

<p align="center">
  <img alt="Arduino Uno" src="https://img.shields.io/badge/Arduino-Uno-00878F?logo=arduino&logoColor=white">
  <img alt="Raspberry Pi 5" src="https://img.shields.io/badge/Raspberry%20Pi-5-A22846?logo=raspberrypi&logoColor=white">
  <img alt="Python 3" src="https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white">
  <img alt="Final robot: 5 languages" src="https://img.shields.io/badge/final%20robot-5%20languages-6355fa">
  <img alt="WRO Bangladesh Nationals 2026: Silver" src="https://img.shields.io/badge/WRO%20Bangladesh%202026-Silver-8a8f98">
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache%202.0-1c2230"></a>
</p>

<p align="center">
  <a href="https://www.nebucoders.org"><img alt="NebuCoders website" src="https://img.shields.io/badge/Website-nebucoders.org-6355fa?logo=googlechrome&logoColor=white"></a>
  <a href="https://instagram.com/nebucoders"><img alt="NebuCoders on Instagram" src="https://img.shields.io/badge/Instagram-@nebucoders-E4405F?logo=instagram&logoColor=white"></a>
  <a href="https://www.facebook.com/share/19H73M8NAy/"><img alt="NebuCoders on Facebook" src="https://img.shields.io/badge/Facebook-NebuCoders-0866FF?logo=facebook&logoColor=white"></a>
</p>

<p align="center"><img src="images/hero.jpg" alt="The final MuseBot AI robot at WRO Asia-Pacific in Hyderabad" width="720"></p>

MuseBot AI is a low-cost robot guide for museums that don't have one. It follows a taped route, stops at each exhibit and tells its story in a natural voice. Visitors can then ask questions out loud, and it answers using facts prepared for that exhibit. The final robot has a tablet face with captions, recognises exhibits by RFID card and has been tested in five languages, including Bangla.

MuseBot AI was built by Team NebuCoders from Bangladesh for the World Robot Olympiad (WRO) Future Innovators 2026 season, "Robots Meet Culture". It won Silver at the Bangladesh Nationals and placed 19th at WRO Asia-Pacific in Hyderabad.

<p align="center">
  <b><a href="https://github.com/nebucoders/MuseBot/archive/refs/heads/main.zip">Download everything (ZIP)</a></b> |
  <b><a href="videos/full-tour.mp4">Watch a full tour</a></b> |
  <b><a href="#build-it">Build your own</a></b>
</p>

> [!NOTE]
> The code and build guide in this repository are for the **two-wheel prototype**. The four-wheel robot in the photo above has different hardware and is shown under [The final robot](#the-final-robot).

## Contents

- [What it does](#what-it-does)
- [Why we built it](#why-we-built-it)
- [Test results](#test-results)
- [Download and start](#download-and-start)
- [Videos](#videos)
- [Simulation](#simulation)
- [How it works](#how-it-works)
- [Components](#components)
- [3D-printed case](#3d-printed-case)
- [Wiring](#wiring)
- [Build it](#build-it)
- [Add your own exhibits](#add-your-own-exhibits)
- [Settings](#settings)
- [Troubleshooting](#troubleshooting)
- [Limitations](#limitations)
- [The final robot](#the-final-robot)
- [Problems we solved](#problems-we-solved)
- [Cost](#cost)
- [Safety and privacy](#safety-and-privacy)
- [What comes next](#what-comes-next)
- [Repository files](#repository-files)
- [Team and credits](#team-and-credits)
- [License](#license)

## What it does

Many small museums have no guide, and a printed label can't answer a question. MuseBot AI can:

- drive along a route and stop at each exhibit, marked by a strip of black tape
- explain the exhibit in a few spoken sentences
- listen to a question and answer it from a fact file about that exhibit
- look up an answer when the file doesn't cover the question, then save it for next time
- refer back to exhibits the visitor has already seen on the same tour
- work questions that past visitors asked often into later explanations
- talk in five languages on the final robot: English, Bangla, Hindi, Spanish and Mandarin ([details](#languages))

The demo tour has three exhibits: a Japanese Daruma doll, a Russian Matryoshka doll and a Bangladeshi Nakshi Kantha.

## Why we built it

Bangladesh's Department of Archaeology looks after 452 sites and runs about 17 to 21 museums. Few of the regional ones offer guided tours. A guide is a monthly salary, can lead only one group at a time and works fixed hours. The Bangladesh National Museum reports about 15 million visitors a year, and around 1.2 million of them come from abroad.

MuseBot AI is meant for places and hours that have no guide today. It isn't meant to replace guides a museum already employs.

| Option | Good at |
|---|---|
| Printed label | Costs almost nothing and never breaks |
| Audio guide | Reliable, and often in several languages |
| QR or phone guide | Cheap to set up |
| Human guide | Adapts to each visitor and can answer anything |

## Test results

These are the team's own figures from the WRO project report. They come from the first prototype after it was fitted with an RFID card reader, which is a later version than the code in this repository.

| Result | Number |
|---|---|
| Tour sessions recorded | 40 |
| Unscripted visitor questions logged | 87 |
| Times it described the wrong exhibit | 0 |
| Answers found in the logs that went outside the approved facts | 0 |
| Facts across the three exhibits | 13,780 |

This exchange is from the tour logs. The robot had no approved facts about other stops, so it said so:

> **Visitor:** Move to Booth 2 please.
>
> **MuseBot AI:** I can only tell you about this Japanese Daruma doll exhibit right here. I don't have information about other booths, but I would love to tell you more about how this good luck charm works!

## Download and start

**Without Git:** [download the ZIP file](https://github.com/nebucoders/MuseBot/archive/refs/heads/main.zip) and extract it.

**With Git:**

```bash
git clone https://github.com/nebucoders/MuseBot.git
cd MuseBot
```

The download is large because it includes the videos and 3D files. Then choose where to start:

| I want to... | You need | Do this |
|---|---|---|
| Watch a simulated tour | A web browser | Open `simulation/index.html` |
| Look inside the robot in 3D | A web browser | Open `3d-model/viewer.html` |
| Chat with the AI guide | Python 3 and a free Google key | Follow [Try the AI on your computer](#try-the-ai-on-your-computer) |
| Print the case | A 3D printer | Follow [3D-printed case](#3d-printed-case) |
| Build the robot | The [components](#components) | Follow [Build it](#build-it) from step 1 |
| Use it for my own museum | A working robot or the AI chat | Follow [Add your own exhibits](#add-your-own-exhibits) |

### Try the AI on your computer

This runs the guide as a text chat, so you don't need the robot, a microphone or a speaker.

1. Install [Python 3](https://www.python.org/downloads/) and open a terminal in the MuseBot folder.
2. Install the two packages the chat needs: `python -m pip install requests python-dotenv`
3. Make a copy of `.env.example` and name it `.env`.
4. Get a [Google AI Studio key](https://aistudio.google.com/apikey) and paste it after `GOOGLE_API_KEY=` in `.env`.
5. Start the chat: `python -X utf8 test_chat.py --booth 1 --no-speak`

Use `--booth 2` or `--booth 3` for the other exhibits, and type `quit` to stop. On macOS and Linux, use `python3` instead of `python`.

## Videos

The final robot follows the tape round a bend to its next stop. This clip is sped up.

<p align="center"><a href="videos/full-tour.mp4"><img src="images/robot-driving.gif" alt="The final robot following the taped track to the next exhibit" width="640"></a></p>

| Video | What it shows |
|---|---|
| [Full tour](videos/full-tour.mp4) (6 min, with sound) | The final robot visits three exhibits, reads their cards and answers questions |
| [WRO booth](videos/wro-booth.mp4) (33 s, no sound) | The team's booth at WRO Asia-Pacific in Hyderabad |

**Earlier test**

<video src="https://github.com/user-attachments/assets/657e7751-1e10-4afc-86d0-78704e7fcdd4" controls width="100%"></video>

**Earlier test with a real visitor**

<video src="https://github.com/user-attachments/assets/874db903-48ef-4db1-a17a-17c4ced8e465" controls width="100%"></video>

## Simulation

Open `simulation/index.html` in a browser to run it. Nothing needs installing. You can jump between stops, change the camera and click an exhibit to read about it.

This 3D simulation shows the final robot leading two visitors around a small museum. The recording is sped up.

<p align="center"><img src="images/simulation.gif" alt="MuseBot AI guiding two visitors to three exhibits in the 3D simulation" width="720"></p>

| The museum route | Stop 1: Daruma doll |
|---|---|
| ![Overview of the museum room with the three stops](images/sim-overview.jpg) | ![MuseBot AI presenting the Daruma doll](images/sim-daruma.jpg) |
| **Stop 2: Matryoshka doll** | **Stop 3: Nakshi Kantha** |
| ![MuseBot AI presenting the Matryoshka dolls](images/sim-matryoshka.jpg) | ![MuseBot AI presenting the Nakshi Kantha](images/sim-nakshi-kantha.jpg) |

The simulation shows the visitor experience. It doesn't run the robot's firmware or AI code.

## How it works

The work is split between two boards. The Arduino Uno handles the motors and sensors, which need steady timing. The Raspberry Pi handles speech, AI and the fact files. A slow AI reply therefore never affects the motors.

<p align="center"><img src="images/architecture.png" alt="The Arduino Uno and Raspberry Pi 5 connected by USB serial at 115200 baud" width="720"></p>

### A tour, step by step

<p align="center"><img src="images/conversation-flow.png" alt="Flowchart of a tour from the welcome line to the goodbye" width="860"></p>

1. The Pi speaks the welcome line and sends `RESUME`. The Uno starts driving.
2. When both sensors read black tape three times in a row, the Uno stops and sends `BOOTH_REACHED:<id>`.
3. The Pi loads that booth's fact file, asks the language model for a short explanation and speaks it.
4. The robot asks for questions, beeps and listens. Seven seconds of silence, or a phrase such as "no thanks", ends the questions.
5. For each question, the Pi finds the 12 facts that share the most words with it and gives them to the language model. The question and answer are saved in `combined_questions.json`.
6. The Pi sends `RESUME` and the robot moves on. After the last booth it says goodbye and the program ends.

### Serial messages

| Direction | Message | Meaning |
|---|---|---|
| Uno to Pi | `BOOTH_REACHED:<id>` | Stopped at a booth. The Uno counts up from 1. |
| Pi to Uno | `RESUME` | Start driving |

### AI services

| Job | Service | Default model or voice | Key |
|---|---|---|---|
| Explanations and answers | Google Gemini | `gemini-flash-lite-latest` | `GOOGLE_API_KEY` |
| Same job, alternative | Groq | `qwen/qwen3.6-27b` | `GROQ_API_KEY` |
| Speech to text | Groq Whisper | `whisper-large-v3-turbo` | `GROQ_API_KEY` |
| Text to speech | edge-tts | `en-US-AriaNeural` | None |

When a question isn't covered by the facts, Gemini searches Google for an answer. Groq answers from the model's own knowledge instead.

## Components

| Part | Qty | Job |
|---|---|---|
| Raspberry Pi 5 with microSD card | 1 | Runs the tour program |
| Arduino Uno | 1 | Controls the motors and reads the sensors |
| TB6612FNG motor driver | 1 | Powers both motors |
| 12V 300 RPM gear motor with wheel | 2 | Drives the robot |
| FC-51 infrared sensor | 2 | Detects the black stop tape |
| USB microphone, or a webcam with one | 1 | Hears questions |
| USB speaker or USB audio adapter with speaker | 1 | Plays speech |
| 12V battery | 1 | Main power |
| Buck converter, 12V to 5V | 1 | Powers the Pi |
| Power switch and emergency stop button | 1 each | Cut the power |
| [3D-printed case](#3d-printed-case) | 1 | Holds everything |
| Swivel caster wheel | 1 | Supports the front |
| USB cable, jumper wires, screws and cable ties | 1 set | Connections and mounting |
| Black tape | 1 roll | Marks the stops |

Choose a buck converter that can supply the current your Pi needs. The official Raspberry Pi 5 supply is rated at 5.1V, 5A. With a 3A supply, the Pi limits the power its USB ports can give the Uno and audio devices.

<p align="center"><img src="images/hardware-parts.jpg" alt="Labelled illustration of the prototype's parts" width="720"></p>

<p align="center"><em>Parts overview. This is an illustration, so your modules may look different, especially the Raspberry Pi and motor driver.</em></p>

| The prototype | Inside the prototype |
|---|---|
| ![The two-wheel MuseBot AI prototype](images/prototype.jpg) | ![Inside the prototype, with the Raspberry Pi, speakers and wiring](images/prototype-inside.jpg) |

## 3D-printed case

These are the case files for the two-wheel prototype. The base has places for the Raspberry Pi, Arduino Uno, TB6612FNG, batteries, two motors and a front caster wheel.

<p align="center"><img src="images/case-exploded.png" alt="The base, lid and camera holder, separated" width="520"></p>

| Base | Lid | Camera holder |
|---|---|---|
| ![Prototype case base](images/case-base.png) | ![Prototype case lid](images/case-lid.png) | ![Camera holder](images/case-camera.png) |

| Part | Print | Edit | Size (mm) |
|---|---|---|---|
| Base | [STL](3d-model/prototype-case/case-base.stl) | [STEP](3d-model/prototype-case/case-base.step), [Python](3d-model/prototype-case/case-base.py) | 243 x 168 x 45 |
| Lid | [STL](3d-model/prototype-case/case-lid.stl) | [STEP](3d-model/prototype-case/case-lid.step) | 241 x 169 x 59 |
| Holder for a Logitech C310 webcam | [STL](3d-model/prototype-case/camera-holder.stl) | [STEP](3d-model/prototype-case/camera-holder.step) | 92 x 39 x 61 |
| Riser ring, 12.7 mm (optional) | [STL](3d-model/prototype-case/riser-ring-optional.stl) | [STEP](3d-model/prototype-case/riser-ring-optional.step) | 241 x 169 x 13 |

**Print settings:** PLA or PLA+, 0.2 mm layers, 3 walls and 20 to 25% infill. Print the base flat on the bed. The base and lid need a printer with a bed of about 256 x 256 mm. The riser ring glues on if you need more height inside.

> [!NOTE]
> Check the parts in your slicer before printing. Thin strips stick out past the rounded front of the base, lid and riser ring, so trim them off after printing. Four thin strips in the lid file aren't joined to the lid and may come loose.

To change the base, edit `case-base.py`, run `pip install cadquery` and then `python case-base.py`. The new files are saved in an `output` folder.

## Wiring

<p align="center"><img src="images/wiring-diagram.png" alt="Wiring diagram for the prototype" width="900"></p>

| Arduino Uno | Connects to |
|---|---|
| D2, D3, D5 | TB6612FNG AIN1, AIN2, PWMA (left motor) |
| D4, D7, D6 | TB6612FNG BIN1, BIN2, PWMB (right motor) |
| D8 | TB6612FNG STBY |
| D10 | Left FC-51 OUT |
| D11 | Right FC-51 OUT |
| 5V | TB6612FNG VCC and both FC-51 VCC pins |
| GND | Common ground |
| USB port | Raspberry Pi USB port |

> [!WARNING]
> - On the TB6612FNG, `VM` takes the 12V motor supply and `VCC` takes 5V logic power. Putting 12V on `VCC` will damage the board.
> - Set the buck converter to 5V with a multimeter **before** connecting the Pi.
> - Power the Uno from the Pi's USB cable. Its `VIN` pin needs 7 to 12V, so don't feed it 5V.
> - Put the switch and emergency stop in series on the battery's positive wire, ahead of everything else.

## Build it

### 1. Assemble the robot

1. Print the [case](#3d-printed-case) and trim off the thin strips.
2. Strap the two motors to the rear trays and screw the caster wheel under the front.
3. Mount both FC-51 sensors under the front, facing down, 0.5 to 1.5 cm above the floor. Place them side by side so that a strip of tape across the route passes under both at once.
4. Mount the boards, battery, switch and emergency stop.
5. Wire everything as shown above. Leave the battery disconnected until you have checked each connection.

### 2. Test the hardware

Install the [Arduino IDE](https://www.arduino.cc/en/software) and choose **Tools > Board > Arduino Uno** and your port. Lift the wheels off the ground, then upload these sketches in order. Open the Serial Monitor at 115200 baud.

| Sketch | What you should see |
|---|---|
| [`motor_test`](motor_test/motor_test.ino) | Each wheel turns forward, then backward, and matches the printed name |
| [`sensor_test`](sensor_test/sensor_test.ino) | `onLine=0` over the floor and `onLine=1` over black tape |
| [`combined_test`](combined_test/combined_test.ino) | Both wheels turn until both sensors see black tape |

Turn the small screw on each FC-51 until it switches cleanly between floor and tape. If the values are reversed, set `SENSOR_ACTIVE_LOW` to `false` in every sketch that uses the sensors.

### 3. Upload the main sketch

Open [`musebot_lfr.ino`](musebot_lfr.ino). The Arduino IDE will offer to move it into a folder with the same name, so accept that and click **Upload**. The motors stay off until the Pi sends `RESUME`.

### 4. Set up the Raspberry Pi

These steps are for Raspberry Pi OS with PipeWire audio.

```bash
sudo apt update
sudo apt install git python3-venv python3-dev portaudio19-dev pipewire-bin wireplumber pipewire-alsa

git clone https://github.com/nebucoders/MuseBot.git
cd MuseBot
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Get a [Google AI Studio key](https://aistudio.google.com/apikey) and a [Groq key](https://console.groq.com/keys), then edit `.env`:

```ini
LLM_PROVIDER=google
GOOGLE_API_KEY=your_google_key
GROQ_API_KEY=your_groq_key
AUDIO_OUTPUT_DEVICE=auto
```

`auto` plays through the system's default speaker. To choose a specific one, use its PipeWire `node.name`, which you can find with `pw-dump | grep node.name`. Never commit your `.env` file.

### 5. Test the software without the robot

Run these with the virtual environment active:

```bash
python3 test_chat.py --booth 1 --no-speak   # type questions, read answers
python3 test_chat.py --booth 1              # type questions, hear answers
python3 mic_check.py                        # check the microphone
python3 test_chat.py --booth 1 --voice      # full voice conversation
```

### 6. Run a tour

1. Lay out a straight route and put a strip of black tape across it at each exhibit. Use a narrow strip so that the sensors end up past it when the robot stops.
2. Connect the Uno to the Pi and check that `ls /dev/ttyACM*` lists `/dev/ttyACM0`. If the name is different, change `SERIAL_PORT` in `musebot_main.py`.
3. Place the robot at the start, pointing along the route, and run:

```bash
python3 musebot_main.py
```

Keep the emergency stop within reach during the first runs.

### 7. Start automatically (optional)

The program ends after each tour, and [`musebot.service`](musebot.service) restarts it for the next visitor. First replace `/home/nebucoders/Desktop/wroai` in that file with the path to your own copy. Then run:

```bash
sudo loginctl enable-linger $USER
mkdir -p ~/.config/systemd/user
ln -sf "$(pwd)/musebot.service" ~/.config/systemd/user/musebot.service
systemctl --user daemon-reload
systemctl --user enable --now musebot.service
```

View its status with `systemctl --user status musebot`, and the log with `tail -f musebot.log`. Turn it off with `systemctl --user disable --now musebot`.

> [!CAUTION]
> The service restarts about three seconds after a tour ends. The robot then says its welcome line and starts driving again.

## Add your own exhibits

1. Copy `knowledgebase_template.json` to `knowledgebase<N>.json`, where `<N>` is the stop's position on the route.
2. Fill it in:

```json
{
  "booth_id": 1,
  "title": "Japanese Daruma Doll",
  "facts": ["Write each fact as a full sentence that can be spoken aloud."],
  "themes": ["good luck charms", "japanese culture"],
  "final": false
}
```

3. Set `"final": true` on the last exhibit only.
4. For more detailed answers, add `knowledgebase<N>_corpus.jsonl` with one `{"text": "..."}` object per line. The three demo files hold 13,780 entries in total.

Answers found online are added to `facts` automatically and nobody checks them first, so review these files regularly.

## Settings

| Setting | File | Default | What it changes |
|---|---|---|---|
| `BASE_SPEED` | `musebot_lfr.ino` | `150` | Driving speed, 0 to 255 |
| `STOP_DEBOUNCE_READS` | `musebot_lfr.ino` | `3` | Black readings in a row needed to stop |
| `SENSOR_ACTIVE_LOW` | `musebot_lfr.ino` | `true` | Sensor polarity |
| `LISTEN_TIMEOUT_S` | `booth_handler.py` | `7` | Seconds to wait for a question |
| `PAUSE_THRESHOLD_S` | `booth_handler.py` | `1.5` | Silence that marks the end of a question |
| `LLM_PROVIDER` | `.env` | `google` | `google` or `groq` |
| `EDGE_TTS_VOICE` | `.env` | `en-US-AriaNeural` | Speaking voice |

[`.env.example`](.env.example) describes the microphone and model settings.

## Troubleshooting

| Problem | Try this |
|---|---|
| `could not open /dev/ttyACM0` | Check the USB cable and the port name. You may need to run `sudo usermod -aG dialout $USER` and log in again. |
| Robot never stops at the tape | Run `sensor_test`, then adjust the sensor height and screw. Both sensors must be over the tape together. |
| Robot stops again as soon as it resumes | The sensors are still over the tape, and the booth count has gone up. Use a narrower strip. |
| Robot drifts to one side | It has no steering correction. Check that the wheels are aligned, and keep the route short. |
| No sound | Check `AUDIO_OUTPUT_DEVICE`. An empty value in `.env` replaces the built-in default. |
| Speech fails but other sounds play | Test `edge-tts` on its own. It is an unofficial service and can change without notice. |
| Microphone is busy or missing | Install `pipewire-alsa` and run `python3 mic_check.py --list`. |

## Limitations

- The prototype drives straight and can't follow a curved line.
- The prototype code is set up for English only.
- It has no obstacle detection, so someone must supervise it.
- Speech, answers and transcription all need an internet connection.
- Visitors' recorded questions are sent to Groq for transcription. Tell visitors before you use the robot in public.
- Answers can still be wrong, even though the model is told to use only the given facts.

## The final robot

After the prototype, the team built a four-wheel version with steering and a tablet face. Its code is not in this repository.

| At WRO Asia-Pacific, Hyderabad | On the demo table |
|---|---|
| ![The NebuCoders booth with MuseBot](images/wro-booth.jpg) | ![MuseBot AI beside its taped track](images/wro-booth-inside.jpg) |
| **From behind, with an exhibit card and tag** | **Admin panel for assigning RFID cards** |
| ![MuseBot AI from behind](images/final-back.jpg) | ![Laptop showing the card assignment page](images/admin-panel.jpg) |
| **Parts inside** | **Exploded view** |
| ![Labelled 3D view of the parts inside the final robot](images/final-inside.jpg) | ![Labelled exploded view of the final robot](images/final-exploded.jpg) |

### 3D models

<p align="center"><img src="images/model-spin.gif" alt="The 3D model of the final robot turning around" width="560"></p>

| Front | Side | Back |
|---|---|---|
| ![Front of the 3D model](images/model-front.jpg) | ![Side of the 3D model](images/model-side.jpg) | ![Back of the 3D model, with the emergency stop and power switch](images/model-back.jpg) |

| File | Use it to |
|---|---|
| [`viewer.html`](3d-model/viewer.html) | Look inside the robot, take it apart and see each part labelled. Download the repository, then open this file in a browser. |
| [`MuseBot.stl`](3d-model/MuseBot.stl) | Turn the model around on GitHub, or open it in most 3D programs |
| [`MuseBot.glb`](3d-model/MuseBot.glb) | Get the model in colour with separate parts, for Blender or a website |

These models show how the final robot looks and haven't been prepared for 3D printing. To print a robot, use the [prototype's case files](#3d-printed-case).

### Prototype and final robot compared

| | Prototype (this repository) | Final robot |
|---|---|---|
| Drive | 2 motors, TB6612FNG | 4 motors, BTS7960 drivers |
| Sensors | 2 FC-51, stopping only | 3 LM393, steering and stopping |
| Exhibit identification | Counts the stops | RC522 RFID cards |
| Face | None | Tablet with eyes and captions |
| Languages | English | English, Bangla, Hindi, Spanish and Mandarin |
| AI | Google and Groq cloud services | Local AI computer on the same Wi-Fi |
| New answers | Saved automatically | Approved by a curator first |

The final robot's three-sensor steering still needs measured testing.

### How the final robot steers

Three infrared sensors sit under the front. Two are on either side of the guide tape, and the third is out at the right corner. A sensor reads dark when it is over tape.

| Left | Right | Corner | Meaning | Action |
|---|---|---|---|---|
| Light | Light | Light | Tape is between the pair | Keep going |
| Dark | Light | Light | Drifted right | Steer left |
| Light | Dark | Light | Drifted left | Steer right |
| Dark | Dark | Dark | Bar of tape across the route | Stop at the exhibit |

The correction starts small and grows for as long as the sensor stays dark. With only light or dark readings, the robot knows which side it drifted to but not how far.

### Cards instead of a camera

Each exhibit has an RFID card, and the visitor taps it on the robot to begin. If a card can't be read, the robot waits. A camera could mistake one object for another and explain the wrong one, and it would also have to cope with reflections, dim light and people in the way. When a museum moves an exhibit, staff reassign its card in the admin panel.

### Face, captions and admin panel

| Tablet face | Live Tour page for staff |
|---|---|
| ![The MuseBot AI face shown on the tablet](images/tablet-face.png) | ![The Live Tour page of the admin panel](images/admin-live-tour.png) |

The face shows whether the robot is driving, speaking or listening. Captions show the words as they are spoken, which helps in a noisy room and for visitors who are deaf or hard of hearing.

Staff use the admin panel to:

- add and edit exhibits and their facts
- assign RFID cards
- follow a live tour and its transcript
- approve, edit or reject draft answers to questions the facts didn't cover

### Languages

The final robot uses a multilingual AI server that runs on a computer on the same Wi-Fi. It can understand a spoken question and reply in the same language.

| Language | Status |
|---|---|
| English | Main language, used for the tours |
| Bangla (বাংলা) | Tested on the server. Speech recognition is less accurate than in the other languages. |
| Hindi (हिन्दी) | Tested on the server |
| Spanish (Español) | Tested on the server |
| Mandarin (中文) | Tested on the server |

The multilingual feature is still experimental. It was added late and had a fault during the event in Hyderabad, so it needs more testing on the robot.

<details>
<summary><b>Final robot connection diagram</b></summary>

![Connection diagram of the final robot](images/final-circuit.png)

</details>

## Problems we solved

| Problem | Cause | Fix |
|---|---|---|
| One motor kept cutting out | Faulty TB6612FNG driver, found after ruling out code, wiring and power | Replaced the driver |
| Robot missed some stops | Each sensor reacted differently to the floor and light | Adjusted every sensor on site and mounted them low |
| Robot kept driving after its program ended | The Uno wasn't told to stop | Added a `STOP` command, sent before the program exits |
| Tour got stuck at one exhibit | Background noise was heard as more questions | Added a five-minute limit at each exhibit |
| Speech errors ended the whole tour | One failed request crashed the program | It retries, then skips that line |
| Admin page slowed the robot | The page checked its status too often | Stored each result for a short time |

Some of these fixes were made in later versions. The sketch in this repository, for example, has no `STOP` command.

## Cost

This is the project report's estimate for one final robot, in parts only. Labour, testing and software aren't included.

| Group | BDT |
|---|---:|
| Raspberry Pi 5, its accessories and Arduino Uno | 26,050 |
| Sensors, RFID, motors, drivers and wheels | 10,140 |
| Tablet, microphone and speaker | 10,200 |
| Battery and power parts | 4,200 |
| Chassis, wiring and fasteners | 4,400 |
| **One robot** | **54,990** (about USD 458) |
| Shared AI computer with an RTX 4060 | 100,000 (about USD 833) |

Several robots can share one AI computer. Five robots and the computer come to BDT 374,950, or 74,990 for each robot.

Prices were checked with shops in Bangladesh in September 2026, but some are the team's own estimates, including the motors, tablet and battery. The estimate uses L298N motor drivers, so the total will change with the BTS7960 drivers.

## Safety and privacy

- The emergency stop cuts battery power to the whole robot, so it works even if the software fails.
- Supervise the robot around visitors. It needs obstacle detection before it can run alone in public.
- Don't leave the battery charging unattended. It has no separate battery management system (BMS).
- Put up a sign saying that the robot listens and what it keeps. The prototype saves questions as text, without names or audio recordings.
- If you use a camera, show the picture live and don't record it.

## What comes next

- measured tests of the four-wheel robot's steering
- obstacle detection
- a protected battery pack
- more reliable speech in Bangla and other languages
- a better microphone for noisy rooms
- interviews with museums and a first pilot
- a taller body, 150 to 170 cm, if funding allows

## Repository files

| File | Purpose |
|---|---|
| `musebot_lfr.ino` | Main Arduino sketch: driving, tape detection and serial messages |
| `musebot_main.py` | Starts the tour and listens to the Uno |
| `booth_handler.py` | Fact search, prompts, language model, speech and question log |
| `knowledgebase1.json` to `knowledgebase3.json` | Exhibit titles, facts and themes |
| `knowledgebase1_corpus.jsonl` to `knowledgebase3_corpus.jsonl` | Larger fact collections for answering questions |
| `knowledgebase_template.json` | Starting point for a new exhibit |
| `motor_test/`, `sensor_test/`, `combined_test/` | Arduino hardware tests |
| `test_chat.py`, `mic_check.py` | Software tests that don't need the robot |
| `musebot.service` | Starts MuseBot AI when the Pi boots |
| `requirements.txt` | Python packages for the Raspberry Pi |
| `simulation/` | The 3D museum tour and its source code |
| `3d-model/` | 3D models of the final robot and an interactive viewer |
| `3d-model/prototype-case/` | Printable case for the prototype, with editable CAD files |
| `videos/` | Full tour and WRO booth videos |
| `images/` | Pictures, with editable diagrams in `images/source/` |

## Team and credits

| Team NebuCoders | Main work |
|---|---|
| Sujail Bin Abdullah ([SujailXD](https://github.com/SujailXD)) | Firmware and AI, circuits and wiring, motors and power, chassis, testing |
| Adal Zuhair Bhuiyan ([dev-adalz](https://github.com/dev-adalz)) | System design, firmware and the AI pipeline |
| Md. Hafiz Ullah ([MDullah2008](https://github.com/MDullah2008)) | Exhibit facts, documentation and presentation |

**Follow NebuCoders:** [Website](https://www.nebucoders.org) | [Instagram](https://instagram.com/nebucoders) | [Facebook](https://www.facebook.com/share/19H73M8NAy/)

Museum figures are from the WRO project report, which credits the Bangladesh Department of Archaeology and the Bangladesh National Museum.

The team used Claude for help with code and design.

The simulation and 3D viewer use [three.js](https://threejs.org) (MIT license).

Component photos in the final robot's connection diagram are from Wikimedia Commons, some cropped: [Arduino Uno](https://commons.wikimedia.org/wiki/File:Arduino_Uno_-_R3.jpg) by SparkFun Electronics (CC BY 2.0), [Raspberry Pi](https://commons.wikimedia.org/wiki/File:Raspberry_Pi_4_Model_B_-_Top.jpg) by Laserlicht (CC BY-SA 4.0), [buck converter](https://commons.wikimedia.org/wiki/File:LM2596_buck_converter_module,_MP1584_buck_converter_module,_and_SDB628_boost_converter_module.jpg) by Matthew Berardi (CC BY-SA 4.0), [emergency stop](https://commons.wikimedia.org/wiki/File:Not-Aus_Bet%C3%A4tiger.jpg) by Stahlkocher (CC BY-SA 3.0) and [RFID reader](https://commons.wikimedia.org/wiki/File:RFID-RC522.jpg) by JrawX (CC0).

## License

The code is released under the [Apache License 2.0](LICENSE).
