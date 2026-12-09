# LinkNLink

LinkNLink-Hubs: Temperatur, Feuchtigkeit, Bewegung und IR/RF-Fernbedienung, lokal gesteuert.

## Installation

Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen. Suchen Sie **LinkNLink**, klicken Sie auf **Installieren** und warten Sie, bis der Container gestartet ist.

## Konfiguration

Weisen Sie jedem Hub im Router eine feste IP-Adresse zu. Geben Sie im Tab **Konfiguration** die IP-Adressen der Hubs (durch Kommas getrennt) und das Aktualisierungsintervall ein, speichern Sie und drücken Sie **Verbindung testen**. Starten Sie in Gladys eine Gerätesuche, um die Hubs hinzuzufügen.

## Verwendung

Jeder Hub wird zu einem Gerät mit Temperatur, Feuchtigkeit und (bei Hubs mit Melder) Bewegung. Die Integration arbeitet nur im lokalen Netzwerk: Es ist kein Cloud-Konto nötig.

## Szenen und Dashboards

**Auslöser**: _Bewegung erkannt_ und _Hub offline_ (einmal pro Änderung, nach Hub filterbar).

**Aktionen**: _IR/RF-Code lernen_ (Fernbedienung auf den Hub richten, der Code wird hexadezimal zurückgegeben), _IR/RF-Code senden_ (Hex oder Base64) und _Sensoren aktualisieren_.

**Widget**: _LinkNLink-Hubs_ zeigt Temperatur, Feuchtigkeit und Verbindung jedes Hubs mit einer Aktualisieren-Schaltfläche.

## Grenzen

Die Kommunikationsframes sind nach der öffentlichen Beschreibung dieser Hub-Familie implementiert und noch nicht auf allen Modellen validiert: Melden Sie Probleme mit den Logzeilen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-linknlink/issues).
