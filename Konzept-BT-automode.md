# Konzept: Automatische Bluetooth-Drucker-Anbindung in Chrome (macOS)

## 1. Vorhaben & Zielsetzung
* **Umgebung:** Geschlossenes Setup auf eigenen Geräten (macOS + Google Chrome).
* **Anforderung:** Eine Webanwendung soll sich nach einmaliger Einrichtung **automatisch** mit einem Bluetooth-Drucker verbinden und diese Verbindung **dauerhaft aufrechterhalten** (inkl. automatischem Reconnect nach Verbindungsabbrüchen oder Neuladen der Seite).

---

## 2. Vorgeschlagener Lösungsansatz (Web Bluetooth API)
Da Browser aus Sicherheitsgründen keinen unkontrollierten Zugriff auf Bluetooth erlauben, kombiniert die Lösung eine einmalige Freigabe mit persistenter Wiederverbindung:

1. **System- & Browser-Vorbereitung (einmalig):**
   * Aktivierung des Chrome-Flags `chrome://flags/#enable-experimental-web-platform-features` für die dauerhafte Geräte-Erkennung (`getDevices()`).
   * Freigabe von Bluetooth für Google Chrome in den macOS-Systemeinstellungen.
2. **Einmalige Kopplung (User-Geste):**
   * Auswahl des Druckers über `navigator.bluetooth.requestDevice()`.
   * Speicherung der `device.id` im `localStorage`.
3. **Automatischer Reconnect & Verbindungserhalt:**
   * Beim Laden der Seite Abruf der erlaubten Geräte via `navigator.bluetooth.getDevices()`.
   * Nutzung von `watchAdvertisements()`, damit macOS (CoreBluetooth) den Drucker im Umfeld erkennt, bevor `gatt.connect()` ausgelöst wird.
   * Überwachung der Verbindung über das Event `gattserverdisconnected` mit automatischer Wiederholungsschleife (Exponential Backoff).

---

## 3. Technische Stolpersteine & Risiken
* **BLE vs. Classic Bluetooth:** Die Web Bluetooth API unterstützt ausschließlich **Bluetooth Low Energy (BLE)**. Viele klassische Bondrucker nutzen jedoch *Bluetooth Classic (SPP/RFCOMM)* und sind über diese API nicht erreichbar.
* **Energieverwaltung der Drucker:** Viele mobile Thermodrucker trennen GATT-Verbindungen nach wenigen Sekunden Inaktivität selbstständig. Ein „dauerhaftes“ Halten erfordert ggf. regelmäßige Keep-Alive-Signale oder ein „Connect-on-Demand“ direkt vor dem Druck.
* **macOS & Browser-Restriktionen:** 
  * Hintergrund-Tabs werden von Chrome gedrosselt (Timer & Reconnects verzögern sich).
  * Nach dem Ruhezustand des Macs oder Neustart des Druckers benötigt CoreBluetooth oft einen kurzen Advertisement-Scan, bevor ein Connect wieder greift.
  * Experimentelle Chrome-Flags können sich mit Browser-Updates ändern.

---

## 4. Weitere Alternativen (für eigene Hardware-Setups)
Da die Anwendung ausschließlich auf eigenen Geräten läuft, stehen stabilere Alternativen zur Verfügung, falls Web Bluetooth an Grenzen stößt:

| Alternative                                                      | Funktionsweise                                                                                                                           | Vorteile                                                                                                                                 | Nachteile                                                                       |
| :--------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| **Web Serial API** (`navigator.serial`)                          | Drucker wird einmalig in macOS gekoppelt (erscheint als `/dev/tty.*`). Chrome greift direkt auf den seriellen Port zu.                   | Funktioniert zuverlässig mit **Bluetooth Classic (SPP)** und USB-Druckern; sehr stabile Verbindung.                                      | Unterstützt kein reines BLE; erfordert einmalige Port-Auswahl im Browser.       |
| **Lokaler Print-Proxy / Bridge** (z. B. Node.js, Python oder Go) | Ein kleiner Hintergrunddienst auf dem Mac hält die native BT-/Netzwerk-Verbindung und nimmt Druckjobs lokal via HTTP/WebSocket entgegen. | **Maximale Stabilität**; kein Browser-Throttling; funktioniert mit jedem Protokoll (BLE, Classic, ESC/POS); echter Auto-Start mit macOS. | Zusätzliche lokale Komponente muss auf dem Mac installiert und gewartet werden. |
| **Chrome Kiosk-App / PWA + Netzwerkdrucker**                     | Umstieg auf WLAN-/LAN-Bondrucker (oder Bluetooth-to-Ethernet-Bridge) und direkter Druck per lokalem Request.                             | Keine Bluetooth-Abbrüche oder Sleep-Probleme; sofortige Druckbereitschaft.                                                               | Hardware-Abhängigkeit (Drucker muss Netzwerk unterstützen).                     |

---

## 5. Empfehlung für das weitere Vorgehen
1. **Protokoll prüfen:** Feststellen, ob der Drucker **BLE** oder **Bluetooth Classic** nutzt.
2. **Prototyp testen:** Bei BLE den Web-Bluetooth-Ansatz mit aktiviertem Chrome-Flag und Vordergrund-Fenster (PWA) testen.
3. **Eskalationsstufe:** Falls Verbindungsabbrüche durch macOS/Drucker-Standby im Alltag stören oder Classic BT genutzt wird, auf die **Web Serial API** oder einen **lokalen Node.js/Python-Print-Proxy** wechseln.
