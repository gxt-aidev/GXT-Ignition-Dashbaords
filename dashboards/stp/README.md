# GlobalXperts STP Process HMI

## Run locally

Serve this directory over HTTP and open `index.html`. For example:

```text
python -m http.server 4176
```

Then open `http://127.0.0.1:4176/`.

## Integrated equipment

The dashboard includes SCR-101, EQ-101/MIX-101, AER-101, BLW-101, CLR-101, MMF-101, DOS-101, CL-101, TWT-101, RAS-101 and WAS-101 as state-aware inline SVG components.

Each equipment card provides simulated **Run**, **Stop**, **Warning** and **Failure** controls. State changes update every copy of the asset, the header alarm counter, the overview counter, the alarm annunciation table and event timeline. Acknowledging an alarm records operator review without clearing the originating equipment condition.

The dosing, filtration, blower, screening and sludge states also influence related simulated process values.

## Client demonstration features

- Six coordinated operating profiles: normal, peak flow, low flow, high solids, storm surge and post-upset recovery. Each profile changes hydraulic flow, basin levels, dissolved oxygen, turbidity, filter loading, chlorine dose, sludge recycle/wasting, equipment animation rate and electrical demand.
- Eleven manually activated alarm scenarios plus a random-condition button. Injected conditions update equipment SVG states, alarm severity/counts, process values, maintenance health and the event journal. The Clear button returns all equipment to the selected operating profile.
- A six-minute rolling historian with 23 common STP data points including pH, conductivity, COD, BOD₅, TSS, ammonia, nitrate, MLSS, SVI, ORP, airflow, sludge blanket and plant demand.
- A dynamic energy and predictive-maintenance view with load allocation, demand history, specific energy, projected daily consumption, estimated carbon impact, vibration, bearing temperature, run hours, health score and next-service estimates.
- One Ignition demo/live-tag indicator per page instead of repeated simulation labels on individual cards.
- A Gujarat multi-plant overview for Ahmedabad, Surat, Vadodara, Rajkot and Bhavnagar. The map uses representative municipal STP sites and intentionally simulated online, maintenance and offline states.
- Alarm-level **Preventive Measures** buttons with progressively generated, state-aware **AI-suggested preventive measures**, plus immediate containment, inspection and return-to-service guidance for every modeled equipment type. Operators can reveal recommendations instantly with **Show all**.
- An expanded Asset Maintenance page covering all 11 process assets with abnormal-energy/current, vibration, torque, differential-pressure and analyzer-drift indicators, remaining useful life, health scoring and modeled replacement planning.
- A management Cost & Profit Analysis page with 7-, 14- and 30-day views of electricity, chemicals, sludge handling, labor, maintenance, compliance, treatment-service revenue, treated-water income, avoided freshwater cost, gross profit, net profit and profit margin.

All values, maintenance predictions and AI-suggested measures are illustrative simulated outputs for demonstration and training; they are not connected to a PLC, SCADA gateway, laboratory instrument, live AI service or safety system.

## Gujarat map research references

City ranking uses 2011 population references. The representative plant entries are based on public records:

- Ahmedabad Municipal Corporation: Vasna, Pirana and Vinzol STP clusters and capacities.
- Surat Municipal Corporation: published drainage treatment-plant list, including Singanpore STP.
- Vadodara Municipal Corporation: commissioned 84 MLD Atladara STP and municipal sewerage records.
- Rajkot Municipal Corporation / public municipal filings: Raiya STP.
- Bhavnagar Municipal Corporation: Kumbharwada STP and published upgrade tender.

The dashboard's connectivity, alarms, financial values, asset condition and online/offline statuses are simulated and must not be interpreted as current municipal operating information.

The dashboard uses the supplied GlobalXperts logo and the same local Plus Jakarta Sans font used by the WTP dashboard.
