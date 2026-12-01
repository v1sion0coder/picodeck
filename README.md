# PicoDeck

Shortcut buttons for your PC, powered by a **Raspberry Pi Pico**, and a Windows app to set up what every button does.

**Website and download:** https://v1sion0coder.github.io/picodeck/

![PicoDeck app](docs/screenshot.png)

## Features

- **New in 1.8:** direct OBS control over the OBS WebSocket (stream, record, pause, scenes, mute sources, replay), soundboard keys, set speaker volume to an exact value, mic keys that switch icon, and a tray menu with status, profiles and mic mute
- **Button lights (1.7):** an LED per button (GP2, GP3, GP4, GP5, GP6, GP14, GP16, GP17, each through a 220–330 Ω resistor to GND) that glows while pressed, while the mic is muted, always, or toggles with each press; brightness in Settings
- **1.6:** Mute Microphone (mutes the Windows mic for every app, key glows red while muted), Open Folder, your own pictures on keys, and a welcome screen for first-time setup
- **Wireless (1.5):** use a Bluetooth serial module (JDY-30, HC-05, HC-06) on the Pico's UART0 and pair it from Settings → Wireless. USB is used whenever the cable is plugged in
- **Updates in the app (1.4):** PicoDeck checks GitHub for new versions and updates itself with one click
- **Instant buttons (1.3):** tap-only keys fire on press, holds fire while still held, repeat while held, no lost presses on fast presses, and a Quick / Normal / Relaxed button timing setting
- **Tap codes:** tap a rhythm of short and long presses across your keys to run an action, so a few buttons can trigger any number of commands
- Tap, double tap and hold on every button: three actions per button
- Drag and drop actions: Discord mute and deafen, OBS hotkeys, media keys, volume, screenshots, websites, apps, typed text and custom hotkeys
- Multi actions that run several steps in a row, with waits in between
- Profiles, buttons that switch profiles, and smart profiles that switch automatically when a chosen app is in front
- Hotkey recorder, copy and paste keys, undo and redo, profile export and import
- Runs in the tray and can start with Windows
- Works with 1, 3 or 8 buttons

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
