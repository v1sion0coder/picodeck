# PicoDeck

A do-it-yourself stream deck built from a **Raspberry Pi Pico**, a breadboard and a few push buttons, plus a Windows app to set up what every button does.

**Website and download:** https://v1sion0coder.github.io/picodeck/

![PicoDeck app](docs/screenshot.png)

## Features

- Tap, double tap and hold on every button: three actions per button
- Drag and drop actions: Discord mute and deafen, OBS hotkeys, media keys, volume, screenshots, websites, apps, typed text and custom hotkeys
- Multi actions that run several steps in a row, with waits in between
- Profiles, buttons that switch profiles, and smart profiles that switch automatically when a chosen app is in front
- Hotkey recorder, copy and paste keys, undo and redo, profile export and import
- Runs in the tray and can start with Windows
- Works with 1, 3 or 8 buttons

## Hardware

| Button | Pico pin | GPIO |
|-------:|---------:|-----:|
| 1 | 20 | GP15 |
| 2 | 17 | GP13 |
| 3 | 16 | GP12 |
| 4 | 15 | GP11 |
| 5 | 14 | GP10 |
| 6 | 12 | GP9 |
| 7 | 11 | GP8 |
| 8 | 10 | GP7 |

Each button connects its GPIO pin to GND. No resistors are needed; the Pico's internal pull-ups are used.

## Setup

1. Install [MicroPython](https://micropython.org/download/RPI_PICO/) on the Pico: hold BOOTSEL, plug it in and copy the `.uf2` file to the `RPI-RP2` drive.
2. Copy [`firmware/main.py`](firmware/main.py) to the Pico (for example with Thonny or `mpremote cp firmware/main.py :main.py`).
3. Download PicoDeck from the [latest release](https://github.com/v1sion0coder/picodeck/releases/latest), unzip it and run `PicoDeck.exe`.

## Building from source

```
npm install
node node_modules/electron/install.js
npm start          # run in development
npm run build      # creates dist/PicoDeck-win32-x64/PicoDeck.exe
```

The app is built with Electron, `serialport` for USB and `koffi` for sending key presses through the Windows API.
