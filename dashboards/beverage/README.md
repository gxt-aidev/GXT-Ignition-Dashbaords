# GlobalXperts Beverage Production HMI

An independent, local HTML/CSS/JavaScript demonstration of a multi-plant beverage-production monitoring system.

## Run locally

Serve this folder over HTTP:

    python -m http.server 4180

Then open http://127.0.0.1:4180/.

## Demonstration scope

- Five representative Indian city hubs: Delhi NCR, Mumbai, Bengaluru, Chennai and Kolkata.
- Product families based on Varun Beverages’ public PepsiCo-licensed portfolio, including Pepsi, Pepsi Black, Mountain Dew, 7UP, Mirinda, Sting, Aquafina, Tropicana Slice and Gatorade.
- One real equipment manufacturer across the line: Krones.
- Krones equipment families represented: Contiflow, Contiform, Modulfill VFS, Checkmat FEM-X, Ergomodul/Contiroll, SynCo, Variopac Pro FS, Modulpal Pro 2AC and VarioClean.
- PackML/ISA-TR88 state values: Execute 6, Held 11, Stopped 2 and Aborted 9.
- Six-minute nonrepeating rolling historian, OEE, product quality, genealogy, alarms, event journal, condition-based maintenance and AI-suggested preventive measures.
- Reconciled per-machine and per-line electrical demand: connected load is adjusted by PackML state and throughput, while compressed air, cooling, pumps and shared utilities are separately allocated.
- A single 30-day financial ledger drives nested 7-, 14- and 30-day views. Each range reports period revenue, period operating cost and period net profit, with comparable daily profit, margin and cost-per-case measures.
- Mechanically constrained SVG motion: the Contiflow agitator remains on its vertical shaft, the Modulpal-style two-axis cell moves from its fixed base, and conveyor/product motion has hidden loop boundaries.
- Nine supplied transparent bottle renders are mapped to the product selector and shown in both the active line-package panel and the current production order card.
- Line Overview includes a fully populated rolling last-eight-hour timeline for all nine assets. Ten-minute blocks retain running, held/minor-stop, fault/major-stop, planned-stop, idle, changeover and no-data history, and are driven by the same PackML and alarm simulation as the equipment cards.
- The multi-site page uses a locally bundled detailed India outline with repositioned city markers and network links.

## Important code note

The PackML state values are standards-based. Diagnostic identifiers such as CF-D203, MF-D142 and VP-D204 are GlobalXperts demonstration codes. Exact Krones PLC/HMI message numbers depend on machine generation, options, controls software and the commissioned project and are not represented as official service codes here.

## Sources used for the reference model

- Varun Beverages, Our Business: https://www.varunbeverages.com/our-business/
- Krones turnkey PET-line reference: https://www.krones.com/en/company/press/magazine/reference/first-ergobloc-l-for-the-ivory-coast.php
- Krones Contiform: https://www.krones.com/en/products/machines/high-performance-blow-moulder-contiform.php
- Krones Contiflow: https://www.krones.com/en/products/process-technology/single-lines/contiflow-mixer/
- Krones Ergomodul: https://www.krones.com/en/products/filling-and-packing-technology/single-machines/labellers/krones-ergomodul/
- Krones SynCo: https://www.krones.com/en/products/filling-and-packing-technology/single-machines/conveyors/synco-container-conveyor/
- Krones Modulpal Pro: https://www.krones.com/en/products/filling-and-packing-technology/single-machines/palletising-technology/krones-modulpal-pro/
- OPC Foundation PackML information model: https://reference.opcfoundation.org/specs/OPC-30050/6
- OMAC PackML: https://www.omac.org/packml
- Wikimedia Commons, India outline.svg (CC BY-SA 3.0): https://commons.wikimedia.org/wiki/File:India_outline.svg

## Disclaimer

This dashboard is not affiliated with or endorsed by Varun Beverages, PepsiCo or Krones. Plant locations are representative demo hubs, not assertions about Varun Beverages’ actual production network. Products and equipment names are used only as factual reference examples. All telemetry, recipes, batches, alarms, maintenance predictions, costs, profits and AI suggestions are simulated for client demonstration and training. They are not operating authority, OEM service instructions or company financial data.
