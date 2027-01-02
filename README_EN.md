<p align="center">
  <img src="docs/bilder/banner.jpg" alt="Truma LIN-CAN Tool" width="100%">
</p>

<h1 align="center">🔥 LIN &amp; CAN Diagnostics for Truma Devices</h1>
<h3 align="center">Unofficial workshop tool for the LIN bus (heaters, air conditioners) and the CAN bus of the new generation (iNet X) – with simple adapters instead of a Baby-LIN</h3>

<p align="center">
  <img src="https://img.shields.io/badge/Bus-LIN%201.3%E2%80%932.2-0089D0" alt="LIN bus">
  <img src="https://img.shields.io/badge/Bus-CAN%20J1939%20(Beta)-0089D0" alt="CAN bus">
  <img src="https://img.shields.io/badge/Hardware-FTDI%20%2B%20TJA1020%2F1021-0075A9" alt="Hardware">
  <img src="https://img.shields.io/badge/Python-3.9%2B-orange" alt="Python">
  <img src="https://img.shields.io/badge/Dependencies-pyserial%20only-brightgreen" alt="pyserial only">
  <img src="https://img.shields.io/badge/UI-Browser-blueviolet" alt="Browser">
  <img src="https://img.shields.io/badge/License-PolyForm%20Noncommercial-blue" alt="License PolyForm Noncommercial">
  <img src="https://img.shields.io/badge/Status-Beta%20%2F%20tested%20on%20a%20real%20heater-yellow" alt="Status">
</p>

<p align="center">
  <a href="README.md">🇩🇪 Deutsch</a> · <strong>🇬🇧 English</strong>
</p>

<p align="center">
  <a href="https://cyclemat.github.io/truma-lin-diagnose/"><strong>🌐 Open the online tool</strong></a> <em>(Beta)</em> – right in your browser, no installation
</p>

> **Identify the heater, read live values, show active faults – and clear the fault memory after the repair.**
>
> **New (beta):** listen to and decode the CAN bus of the new generation (iNet X, Aventa 2nd generation, RV Core) –
> and emulate a device of your own for testing. See [wiki: CAN / iNet X](https://github.com/cyclemat/truma-lin-diagnose/wiki/CAN-iNet-X).

---

## 🚧 Beta – tested on a real heater

**The whole tool is beta.** It is fully tested against a **byte-accurate simulation** (identification, live values, fault
texts, unlocking of 2018+ units). **First test on real hardware (December 2026):** Combi gas 2018+ (software 2.0.1)
with an FTDI adapter (FT232R) and a TJA1021 module, **Python and online version**:

- ✅ Identification, live values (0x21/0x22) and **reading the fault log** (entries with fault number, operating hours,
  burner starts, voltage) work.
- ✅ **Clearing the fault memory** works. Tip: read it first and save the file.
- ✅ The **online version** (browser) works on the real heater.
- 🔒 **Unlocking an active lockout** only works if you load your own `secret.txt` file with the key (see the note below).
- ❓ All other devices are still untested on real hardware.
- Important for master mode: common **ground** with the heater, transceiver supplied with **12 V**, SLP high, master
  jumper set, CP Plus unplugged.

If you have a Truma heater and a LIN adapter on your bench – or a system with iNet X and a USB-CAN adapter: feedback
and captures are very welcome!

---

## 🚀 About

Truma heaters talk over the **LIN bus**. The official diagnostics need an expensive Baby-LIN adapter. This tool does
the same reading with an **FTDI USB adapter and a LIN transceiver costing a few euros** – the UI runs in your
browser.

The newer generation (iNet X, Aventa 2nd generation, RV Core) speaks **CAN (J1939)**. The online tool has cards of its
own for it: listen and decode with a **USB-CAN-A adapter** and – for testing – emulate a device of your own (details in
the [wiki](https://github.com/cyclemat/truma-lin-diagnose/wiki/CAN-iNet-X)).

> 💡 **Where it comes from:** In [Simple Open Camper](https://github.com/cyclemat/simple-open-camper) I already
> control the Truma heater over the LIN bus. When repairing a Combi (burner/gas nozzle) I was missing a tool that
> tells me **what** is actually wrong with the heater – and that removes the old fault from memory after the repair.
> That is how this tool came about.

- 🖥️ Runs on any PC with Python – **only `pyserial`** is needed
- 🌐 Browser UI, opens by itself
- 🧪 **Built-in simulator**: try everything without hardware

> ⚠️ **Diagnostics and repair only.** **Unlocking an active lockout** (the device's challenge-response) only works if
> you load your own `secret.txt` file with the key – the key is **not** supplied. The device
> allows only a limited number of unlocks, and clearing a fault does not replace troubleshooting. After a repair, a gas
> heater has to be inspected by trained personnel or a gas safety check.

---

## ✨ Features *(all beta)*

- 🔎 **Device identification** via the product ID (service B2) → device family (Combi, VarioHeat, AquaGo, Aventa, Mover …)
- 🔀 **Master / slave switch** in the online tool: diagnostics as master, or safely listen only while the CP plus
  stays master – with a table of all captured frames and checksums
- 🔓 **Unlock diagnostics** (service B7) on Combi 2018+, VarioHeat, AquaGo and the air conditioners – only then do
  these units answer with their diagnostic values
- 🌡️ **Live values** with units: temperatures, voltages, fans, gas valves, flame monitoring, heating levels …
- 🚨 **Active faults** with fault number and source (control unit, burner, main board) – the meaning is in the
  manufacturer's service documentation
- 📜 **Read the fault memory** – past faults with **fault number, operating hours and readings** at the time of the
  fault (temperatures, supply voltage, burner starts …), saving to a file
- 🧹 **Clear the fault memory** – only after a successful repair, with double confirmation
- 📋 **Log window** in the UI: what was sent and received
- 🔁 **Listen to & decode CAN** (new generation, online only): who writes which topic/value, fault-memory entries –
  never transmits
- 🧪 **Emulate a device** (CAN, online only): registers with the iNet X panel as a device of its own and reports raw
  values – transmits, only after a switch and a confirmation

### Supported devices

| Device | Identification | Live values & faults |
|---|---|---|
| Combi gas before 2018 (ID 0x0301) | *(Beta)* | *(Beta)* – checked in simulation |
| Combi gas 2018+ (ID 0x0340) | ✅ checked on a real heater | ✅ checked on a real heater (live values, reading and clearing the fault log) |
| Combi D diesel 2018+ (ID 0x0320) | *(Beta)* | *(Beta)* – checked in simulation |
| VarioHeat (ID 0x0620) | *(Beta)* | *(Beta)* – checked in simulation |
| AquaGo (ID 0x0903) | *(Beta)* | *(Beta)* – checked in simulation |
| Air conditioner Aventa (K2, ID 0x0C00) | *(Beta)* – address 0x02 | *(Beta)* – checked in simulation |
| Air conditioner K1/K3 (ID 0x0C07) | *(Beta)* – address 0x02 | *(Beta)* – only checked against its own profile |
| Other Aventa, Mover | *(Beta)* – device family only | not yet – profile missing |

---

## 📋 Requirements

- **PC** with Windows, Linux or macOS and **Python 3.9+**
- **FTDI USB adapter** (3.3 V TTL)
- **LIN transceiver**, e.g. TJA1020 or TJA1021 (ready-made modules with a master jumper are easiest)
- **12 V** for the transceiver – usually straight from the heater or the vehicle supply
- For **CAN** (online only): a **USB-CAN-A** adapter and Chrome/Edge on a PC – or build your own from an **ESP32‑C3 Super Mini** (firmware [`adapter-c3/`](adapter-c3/), same protocol, CAN **and** LIN)

---

## 🔌 Wiring

### Master or slave?

A LIN bus has exactly **one master**: it sets the pace and polls the devices one after another. The heater is always
a **slave** – it only answers when asked. In the vehicle the **CP plus** is normally the master. The online tool has a
switch for this:

| Mode | CP plus | Master jumper | The tool … | Use |
|---|---|---|---|---|
| **Slave – listen only** | stays connected (master) | **open** (INH unconnected) | sends **nothing**, only listens | first, safe wiring test |
| **Master – diagnostics** | **unplug** | **set** (INH ↔ LIN or 1 kΩ + diode) | polls itself | device ID, diagnostic values, active faults |

**Slave – listen only** (CP plus stays master):

![Wiring slave](docs/bilder/lin_slave.svg)

**Master – diagnostics** (CP plus unplugged):

![Wiring master](docs/bilder/lin_master.svg)

**RJ12 socket on the Combi:** **pin 3 = LIN**, **pin 5 = ground**, no 12 V on the socket – please measure before
connecting *(Beta)*. Beware of reversed telephone cables: there LIN ends up on pin 4 at the other end. Details in the
**[wiki (German): connection and RJ12 pinout](https://github.com/cyclemat/truma-lin-diagnose/wiki/Anschluss-und-RJ12)**.

![RJ12 pinout](docs/bilder/rj12_truma.svg)

### General

```
PC ── USB ── FTDI (3.3 V TTL) ── TX/RX ── LIN transceiver ── LIN ──── heater
                                              │  12 V ──────────────── + 12 V
                                              │  GND ───────────────── ground
```

- The PC is the **master**: pull-up **1 kΩ + diode to 12 V** on the LIN pin (jumper on many modules).
- **Only one master on the bus** → **disconnect** the control panel (e.g. CP plus) during diagnostics.
- Set the **FTDI latency timer to 1 ms** (Device Manager → Ports → Properties → Port Settings → Advanced), otherwise
  the timing is too slow for LIN.
- **Baud rate:** all heaters (Combi, VarioHeat, AquaGo, Aventa) **9600** – preselected. Only CI-BUS/CP plus uses 19200.

---

## 📦 Installation and start

### 🌐 Online in the browser – no installation *(Beta)*

Like an online flasher: open the page in **Chrome or Edge on a PC**, press **Connect adapter**, choose the port –
done. No Python, nothing to install. Without an adapter you can start the simulator there.
**Save capture** downloads all frames as a text file. The page is available in German and English.

➡️ **[Open the online tool](https://cyclemat.github.io/truma-lin-diagnose/)** *(Beta)*

### 🧪 Try it without hardware (Python)

```
python server.py --sim
```
(Windows: double-click **`start.bat`**)

The browser opens `http://127.0.0.1:8777`. Choose a **simulated device** („Simuliert: …“) in the port menu → **Verbinden & erkennen**
(connect & identify) → **Diagnose freischalten** (unlock diagnostics). You will see the device, live values and a
sample fault.

> ℹ️ The UI is currently German only.

### 🔧 With a real heater

1. Once: `pip install -r requirements.txt`
2. Connect the adapter (see [Wiring](#-wiring)), disconnect the control panel.
3. Start:
   ```
   python server.py
   ```
   (Windows: double-click **`start_hardware.bat`**)
4. Choose the COM port, baud **9600**, **Verbinden & erkennen**. Then press **Diagnose freischalten** (Combi 2018+,
   VarioHeat, AquaGo, air conditioners).

### 📜 Fault memory

Both UIs (online and Python) have a **Fault memory (beta)** card: **Read** shows every stored fault with fault
number, operating hours and the readings at the time of the fault (raw data expandable). **Save to file** keeps the
image, **Erase (after repair)** asks twice. Please read only first and keep the file.

| Device | Method | Entries |
|---|---|---|
| Combi up to 2018, VarioHeat, AquaGo, old diesel Combi | memory services (B9/BA/BC) | decoded |
| Combi gas/diesel from 2018 (software 2.x and later) | fault log service (B2 read, BE erase) | decoded, newest first |
| Air conditioners with new electronics | fault log service | decoded |
| Older air conditioners | memory services | raw only |
| Combi from 2018 with software 1.x | – | not supported yet (erasing there only works through the lockout protection – which stays out of scope) |

Also on the command line:

```
python errorlog.py read  COM5 0x0340             # read the fault memory
python errorlog.py clear COM5 0x0340 CONFIRM     # clear – only AFTER a successful repair
```

Without `CONFIRM` at the end nothing is cleared.

### 🔁 New generation (CAN): listen and emulate a device *(beta, online only)*

The newer devices (iNet X, Aventa 2nd generation, RV Core) speak CAN (J1939). The online tool has two cards for this,
both used with a **USB-CAN-A** adapter (Chrome/Edge on a PC):

- **Listen & decode** – never transmits (adapter in silent mode). Shows who writes which topic/value, plus fault-memory
  entries. A capture can also be pasted.
- **Emulate a device** – **transmits**. The tool registers with the iNet X panel (broker) as a device of its own,
  announces its own topics (templates: second battery, leisure battery, solar, water tanks, switches, or your own device
  as JSON) and reports raw values. This shows whether a display shows foreign devices and how it scales the raw values.
  It writes nothing to other devices; it only starts with the “Allow transmitting” switch and a confirmation, **Stop**
  takes effect immediately.

Both are only tested against a re-built broker, **not yet on a real system**. Check the bitrate (250 or 500 kbit) with
listening first. Guide: [wiki: CAN / iNet X](https://github.com/cyclemat/truma-lin-diagnose/wiki/CAN-iNet-X).

---

## 🛠 Maintenance and tests

| Action | Command |
|---|---|
| Start simulator | `python server.py --sim` |
| Start with hardware | `python server.py` |
| Tests against the simulation | `python test_sim.py` |
| Regenerate online profiles (after changing `profiles.py`) | `python tools/export_profile.py` |
| Tests of the online version | open `tools/test_web.html` in Chrome |
| Read fault memory | `python errorlog.py read <COMx> <FID>` |

`test_sim.py` checks PID and checksum, the profiles (bit positions without overlap), device identification, live
values with units, active faults, the unlock step (including the second attempt for older AquaGo units) and our own
procedure for reading, decoding and erasing the fault memory – for all profiles, including the fallback for older
air conditioners. The simulation answers the way `errorlog.py` expects; whether a real device answers the same way is
**not** tested by this.

---

## 📁 Structure

| File | Content |
|---|---|
| `server.py` | Web server (Python standard library only) |
| `controller.py` | Flow: connect, identify, unlock, poll values, faults |
| `linbus.py` | LIN master: break, PID, checksum, frames, diagnostic frames, serial transport |
| `profiles.py` | Own device profiles: frames, bit positions, scaling, units |
| `devices.py` | Decode values, identify device family |
| `ldfparse.py` | Parser for LIN description files (LDF, LIN 1.3–2.2) – no LDF files included |
| `errorlog.py` | Read/clear fault memory |
| `sim.py` | Simulated device for testing without hardware |
| `test_sim.py` | Tests against the simulation |
| `web/` | UI for the Python version |
| `docs/` | Online version (Web Serial, runs entirely in the browser): LIN (`lin.js`) and CAN (`can.js`) |
| `tools/` | Profile export for the online version, browser test |

---

## ⚠ Known limitations

- **Tested on a real heater** (Combi gas 2018+: reading and clearing, Python and online version) – see above.
- **Fault memory:** reading and clearing are checked on the Combi gas 2018+, all other devices only against the
  simulation. Reading the full log (up to 1024 entries) takes about 1 s per entry. Some values are raw
  (e.g. flow and currents on the AquaGo, states). Older air conditioners: raw only. Combi from 2018 with software 1.x:
  not supported yet. Saved images from real devices help with checking.
- Live values for Combi, VarioHeat, AquaGo and the air conditioners Aventa (K2) and K1/K3; other Aventa models and
  movers are only identified.
- Many diagnostic values are raw values (states, counters) without plain text.
- There are **no fault texts** for fault numbers – they belong to the manufacturer and are not included.
- **Unlocking an active lockout** only works with your own `secret.txt` (one hex byte, stays on your computer); the key is not supplied. It bypasses a protection function – only after the cause is fixed, at your own risk.
- **CAN (new generation):** only tested against a re-built broker, not yet on a real system. Check the bitrate
  (250 or 500 kbit) with listening first.

---

## 🧩 Data, protocol & related projects

- **Everything in this repo is written independently** – no code, files, texts or databases from Truma.
- The device profiles only contain the **protocol facts** needed to work with the device (frame ID, bit position,
  scaling, unit), with our own names and our own selection.
- No manufacturer fault texts, no manufacturer LIN description files.
- Related: [Simple Open Camper](https://github.com/cyclemat/simple-open-camper) – controls Truma heaters and Alde over
  the LIN bus in everyday use.

---

## 🛠 Feedback & contributions

- Please report bugs and ideas as an issue – ideally with device, FID and a capture from the log window
- Tested it on a real heater? Please let me know – even if it didn't work!

---

## ❤ Support & donations

This project is built in my spare time. If it helps you, I'd be happy about a coffee:

**[☕ PayPal – support CycleMat](https://paypal.me/cyclemat)**

No pressure, no ads, no paywall – just source-available with passion ❤

---

## 📜 License

**[PolyForm Noncommercial 1.0.0](LICENSE)** – Copyright © 2026 cyclemat.

- ✅ **Allowed:** private use, modification, sharing – for non-commercial purposes.
- ❌ **Not allowed without a separate licence:** selling the software or devices running it, or offering it as a
  service.

---

## 📄 Trademark notice

> ⚠️ **I have nothing to do with Truma.** I am not an employee, partner or dealer of Truma and do not act on their
> behalf. This tool is **not a Truma product** and is neither tested nor supported by Truma – please do **not**
> contact Truma service about it.

**Private hobby project.** Not affiliated with Truma Gerätetechnik GmbH & Co. KG, Lipowsky (Baby-LIN) or FTDI. The
names mentioned are trademarks of their respective owners and are used for description only. Work on gas systems
belongs in competent hands – use at your own risk.

---

<p align="center"><strong>CycleMat · Understand your heater instead of guessing.</strong></p>

---

## 💬 Why non-commercial?

I build this in my spare time, for the love of it, and share it for free. Anyone is welcome to use, modify and pass it on for **private, non-commercial** purposes – that's exactly what it's here for, and it makes me happy to see it used.

What I deliberately **don't** want: other people making money off my work. That's why the project is under the **PolyForm Noncommercial** license and not a classic open-source license. This isn't nitpicking – my work has already been taken by others and turned into profit once. It won't happen to me a second time.

In short: **use it, learn from it, tinker, share it – always welcome. Commercial use – only by arrangement with me.**

Thanks for understanding ❤
