# Pico Stream Deck firmware (MicroPython)
# Sends button events to the PC over USB, one per line:
#     B1 DOWN    B1 UP         (every press and release, used for tap codes)
#     B1 TAP     B1 DOUBLE     B1 HOLD   (for older PicoDeck versions)
# The PC app decides what each event does. The PC can send "PING".
# The Pico's own green LED flashes while any button is held down.
#
# Wiring: each button goes between its GP pin and GND (the - rail).
#   B1 = GP15 (pin 20)   B2 = GP13 (pin 17)   B3 = GP12 (pin 16)   B4 = GP11 (pin 15)
#   B5 = GP10 (pin 14)   B6 = GP9  (pin 12)   B7 = GP8  (pin 11)   B8 = GP7  (pin 10)
# Pins with nothing connected are simply never "pressed", so 1, 3 or 8 buttons all work.
#
# Wireless (optional): a JDY-30 / HC-05 style Bluetooth module on UART0.
#   module TXD -> GP1 (pin 2)   module RXD -> GP0 (pin 1)   VCC -> VBUS (pin 40)   GND -> GND
# Every event also goes out over Bluetooth, and "PING" works there too.
import machine, time, sys, select

BUTTON_PINS = [15, 13, 12, 11, 10, 9, 8, 7]   # B1 .. B8
HOLD_MS     = 600     # hold this long = HOLD
DOUBLE_MS   = 300     # second tap within this time = DOUBLE
DEBOUNCE_MS = 25     # ignore contact bounce this long after a change
CONFIRM_READS = 2
BT_NAME     = "PicoDeck"   # name the Bluetooth module shows to the PC

onboard = machine.Pin("LED", machine.Pin.OUT)
bt = machine.UART(0, baudrate=9600, tx=machine.Pin(0), rx=machine.Pin(1), timeout=0)


def send(line):
    print(line)
    bt.write(line + "\r\n")


def emit(n, kind):
    send("B%d %s" % (n, kind))


def bt_setup():
    # Gives the module the name PicoDeck (once; it remembers it). Only works while
    # nothing is connected to it, which is the case right after power-up.
    try:
        while bt.any():
            bt.read()
        bt.write("AT+NAME\r\n")
        time.sleep_ms(300)
        r = bt.read() or b""
        if r.startswith(b"+NAME=") and BT_NAME.encode() not in r:
            bt.write("AT+NAME" + BT_NAME + "\r\n")
            time.sleep_ms(300)
            bt.read()
    except Exception:
        pass


bt_setup()


class Button:
    # Fast debounce: a press counts after 2 matching reads in a row (about 2 ms),
    # then the button ignores bounce for DEBOUNCE_MS. Presses reach the PC at once.
    def __init__(self, n, gp):
        self.n = n
        self.pin = machine.Pin(gp, machine.Pin.IN, machine.Pin.PULL_UP)
        self.changed = time.ticks_add(time.ticks_ms(), -DEBOUNCE_MS)
        self.count = 0
        self.down = False
        self.t_down = 0
        self.t_up = 0
        self.taps = 0
        self.held = False

    def update(self, now):
        pressed = self.pin.value() == 0
        if pressed != self.down and time.ticks_diff(now, self.changed) >= DEBOUNCE_MS:
            self.count += 1
        else:
            self.count = 0
        if self.count >= CONFIRM_READS:
            self.count = 0
            self.changed = now
            if pressed:                                          # pressed
                self.down = True
                self.t_down = now
                self.held = False
                emit(self.n, "DOWN")
            else:                                                # released
                self.down = False
                emit(self.n, "UP")
                if self.held:
                    self.taps = 0
                else:
                    self.taps += 1
                    self.t_up = now

    def _legacy(self, now):
        if self.down and not self.held and time.ticks_diff(now, self.t_down) >= HOLD_MS:
            self.held = True
            self.taps = 0
            emit(self.n, "HOLD")

        if not self.down and self.taps:
            if self.taps >= 2:
                emit(self.n, "DOUBLE")
                self.taps = 0
            elif time.ticks_diff(now, self.t_up) >= DOUBLE_MS:
                emit(self.n, "TAP")
                self.taps = 0


buttons = [Button(i + 1, gp) for i, gp in enumerate(BUTTON_PINS)]

poll = select.poll()
poll.register(sys.stdin, select.POLLIN)
buf = ""
btbuf = b""
PONG = "PONG STREAMDECK %d" % len(buttons)

send("STREAMDECK READY %d" % len(buttons))

while True:
    now = time.ticks_ms()
    for b in buttons:
        b.update(now)
        b._legacy(now)
    onboard.value(1 if any(b.down for b in buttons) else 0)
    while poll.poll(0):                       # from the PC over USB
        ch = sys.stdin.read(1)
        if ch in ("\n", "\r"):
            if buf.strip().upper() == "PING":
                print(PONG)
            buf = ""
        else:
            buf += ch
    if bt.any():                              # from the PC over Bluetooth
        btbuf += bt.read()
        while b"\n" in btbuf:
            line, btbuf = btbuf.split(b"\n", 1)
            if line.strip().upper() == b"PING":
                bt.write(PONG + "\r\n")
        if len(btbuf) > 64:
            btbuf = b""
    time.sleep_ms(1)
