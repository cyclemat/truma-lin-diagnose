<h1 align="center">🔥 LIN Diagnostics for Truma Heaters</h1>
<h3 align="center">Unofficial workshop tool for the LIN bus – with a simple FTDI adapter instead of a Baby-LIN</h3>

<p align="center">
  <img src="https://img.shields.io/badge/Bus-LIN%201.3%E2%80%932.2-0089D0" alt="LIN bus">
  <img src="https://img.shields.io/badge/Hardware-FTDI%20%2B%20TJA1020%2F1021-0075A9" alt="Hardware">
  <img src="https://img.shields.io/badge/Python-3.9%2B-orange" alt="Python">
  <img src="https://img.shields.io/badge/Dependencies-pyserial%20only-brightgreen" alt="pyserial only">
  <img src="https://img.shields.io/badge/UI-Browser-blueviolet" alt="Browser">
  <img src="https://img.shields.io/badge/License-PolyForm%20Noncommercial-blue" alt="License PolyForm Noncommercial">
  <img src="https://img.shields.io/badge/Status-Beta%20%2F%20untested-yellow" alt="Status">
</p>

<p align="center">
  <a href="README.md">🇩🇪 Deutsch</a> · <strong>🇬🇧 English</strong>
</p>

<p align="center">
  <a href="https://cyclemat.github.io/truma-lin-diagnose/"><strong>🌐 Open the online tool</strong></a> <em>(Beta)</em> – right in your browser, no installation
</p>

> **Identify the heater, read live values, show active faults – and clear the fault memory after the repair.**

---

## 🚧 Beta – nothing tested on real hardware yet!

**The whole tool is beta.** It is fully tested against a **byte-accurate simulation** of a Combi (identification, live values, fault
texts, unlocking of 2018+ units). It has **not yet run on a real heater**.

- FTDI timing (break, latency timer) on a real bus is unverified.
- **Reading/clearing the fault memory** is reconstructed. Please **read only** first and
  compare the raw frames with the protocol documentation before clearing anything.

If you have a Truma heater and a LIN adapter on your bench: feedback and captures are very welcome!

---

## 🚀 About

Truma heaters talk over the **LIN bus**. The official diagnostics need an expensive Baby-LIN adapter. This tool does
the same reading with an **FTDI USB adapter and a LIN transceiver costing a few euros** – the UI runs in your
browser.

> 💡 **Where it comes from:** In [Simple Open Camper](https://github.com/cyclemat/simple-open-camper) I already
> control the Truma heater over the LIN bus. When repairing a Combi (burner/gas nozzle) I was missing a tool that
> tells me **what** is actually wrong with the heater – and that removes the old fault from memory after the repair.
> That is how this tool came about.

- 🖥️ Runs on any PC with Python – **only `pyserial`** is needed
- 🌐 Browser UI, opens by itself
- 🧪 **Built-in simulator**: try everything without hardware

> ⚠️ **Diagnostics and repair only.** The tool does **not unlock an active lockout** – the access protection
> (challenge-response) required for that is deliberately **not** reproduced. After a repair, a gas heater has to be
> inspected by trained personnel or a gas safety check.

---

## ✨ Features *(all beta)*

- 🔎 **Device identification** via the product ID (service B2) → device family (Combi, VarioHeat, AquaGo, Aventa, Mover …)
- 🔀 **Master / slave switch** in the online tool: diagnostics as master, or safely listen only while the CP plus
  stays master – with a table of all captured frames and checksums
- 🔓 **Unlock diagnostics** on Combi 2018+ (service B7) – these units only answer afterwards
- 🌡️ **Live values** with units: temperatures, voltages, fans, gas valves, flame monitoring, heating levels …
- 🚨 **Active faults** with fault number and source (control unit, burner, main board) – the meaning is in the
  manufacturer's service documentation
- 📜 **Read the fault memory** (memory services B9/BA)
- 🧹 **Clear the fault memory** (BC) – only after a successful repair, with confirmation
- 📋 **Log window** in the UI: what was sent and received

### Supported devices

| Device | Identification | Live values & faults |
|---|---|---|
| Combi gas before 2018 (ID 0x0301) | *(Beta)* | *(Beta)* – checked in simulation |
| Combi gas 2018+ (ID 0x0340) | *(Beta)* | *(Beta)* – checked in simulation |
| Combi D diesel 2018+ (ID 0x0320) | *(Beta)* | *(Beta)* – checked in simulation |
| VarioHeat, AquaGo, Aventa, Mover | *(Beta)* – device family only | not yet – profile missing |

---

## 📋 Requirements

- **PC** with Windows, Linux or macOS and **Python 3.9+**
- **FTDI USB adapter** (3.3 V TTL)
- **LIN transceiver**, e.g. TJA1020 or TJA1021 (ready-made modules with a master jumper are easiest)
- **12 V** for the transceiver – usually straight from the heater or the vehicle supply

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
4. Choose the COM port, baud **9600**, **Verbinden & erkennen**. On a Combi 2018+ also press
   **Diagnose freischalten**.

### 📜 Fault memory

Command line only for now:

```
python errorlog.py read  COM5 0x0340             # read the fault memory
python errorlog.py clear COM5 0x0340 CONFIRM     # clear – only AFTER a successful repair
```

Without `CONFIRM` at the end nothing is cleared.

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
values with units, active faults and the unlock step – for all three Combi profiles.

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
| `docs/` | Online version (Web Serial, runs entirely in the browser) |
| `tools/` | Profile export for the online version, browser test |

---

## ⚠ Known limitations

- **Not yet tested on a real heater** – see above.
- Fault memory via command line only, not yet in the UI.
- The **fault history** (several entries with operating hours and readings) is not decoded yet.
- Live values for the Combi only; VarioHeat, AquaGo and Aventa are identified but not read yet.
- There are **no fault texts** for fault numbers – they belong to the manufacturer and are not included.
- **Active lockouts cannot be unlocked** – this is intentional and will stay that way.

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

No pressure, no ads, no paywall – just open source with passion ❤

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
