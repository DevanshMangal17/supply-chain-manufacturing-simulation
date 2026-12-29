# Reference note

Generated from the engine by `npm run reference`. Items marked [Assumption] are game balancing, not course material.

## 1. Concepts taken from the folder

| Term | Formula or idea | Use in the game | Source |
| --- | --- | --- | --- |
| OEE | Availability × Performance × Quality | Computed daily for Blending and Packaging. Speed lifts P and lowers Q. | SCPM session notes 1 to 18 |
| OPE and asset productivity | Plant-level effectiveness, read beside sales per asset | The process pillar uses the lowest stage OEE, so a fast non-constraint earns nothing. | SCPM session notes 1 to 18 |
| OTIF | On-time and in-full quantity ÷ quantity due | Old backlog ships first, so today's orders slip. Kept separate from fill rate. | Supply Chain Planning slides (PPT MERGED) |
| Theory of Constraints and Drum-Buffer-Rope | System output = output of the constraint | The huddle names the constraint. WIP protects it. Gains elsewhere only build stock. | SCPM session notes 1 to 18 |
| Takt time | Available production time ÷ customer demand | If line cycle time is above takt, backlog grows. | SCPM session notes 1 to 18 |
| SMED and capacity release | Hours released = changeovers × (old time - new time) | Shorter changeovers return blender hours. They earn only if the hours become sales. | SCPM Assignment 2, Case 5: Gharzi Chemicals |
| Cash-to-cash cycle | DIO + DSO - DPO | Stretching payables raises DPO and lowers supplier goodwill. | Supply Chain Planning slides (PPT MERGED) |
| Cost of quality | Prevention + Appraisal + Internal failure + External failure | Prevention lowers defects. Appraisal only moves failure from outside to inside. | Operations Strategy sessions 13 to 15 |
| External failure | Escaped tonnes × value × penalty multiple | Defects the lab misses return as credit notes. | Operations Strategy sessions 13 to 15 |
| Time to survive and time to recover | Exposure = max(0, TTR - TTS) | Stock cover against days to the next receipt. Drives the risk pillar. | Operations Strategy sessions 13 to 15 |
| Safety stock and reorder point | SS = Zσ, ROP = lead-time demand + SS | The buyer orders up to lead time plus safety cover. Safety cover is a lever. | Supply Chain Planning Study Guide |
| Bullwhip effect | Causes: batching, price moves, repeated forecast updates, gaming | Bulk lots arrive in waves, queue at the dock and pull cash forward. | Bullwhip effect debrief |
| Vendor-managed inventory | Supplier replenishes from shared consumption data | Lowers lead time risk and cover. Raises dependence. | Bullwhip effect debrief |
| S&OP consensus | One demand number across Sales, Planning, Supply and Finance | Separate numbers inflate stock and cut mix fill. | Supply Chain Planning Study Guide |
| Kraljic matrix | Business impact × supply risk | A low-spend single source is a bottleneck item. Secure supply before price. | Procurement & Strategic Sourcing Study Guide |
| Total cost of ownership | Price + quality + freight + inventory + risk | Lowest-price sourcing cuts PPV and raises the incoming defect rate. | Procurement & Strategic Sourcing Study Guide |
| Purchase price variance | Actual price against standard price | The planning deck warns that PPV rejects flexibility. The game lets you feel why. | Supply Chain Planning slides (PPT MERGED) |
| Three-way match | Invoice = purchase order = goods receipt | Decides the invoice and maverick-buying dilemmas. | Procurement & Strategic Sourcing Study Guide |
| Supplier scorecards | Quality, delivery, cost and relationship | Supplier goodwill summarises the relationship. | Procurement & Strategic Sourcing Study Guide |
| Dock-to-stock time | Arrival to available | Material at the dock cannot be blended. | Warehouse KPI library and Inward operations deck |
| Inventory accuracy | Physical stock against system stock | Phantom stock delays reorders and shorts the blenders. | Warehouse KPI library and Inward operations deck |
| FIFO | Oldest stock leaves first | Skipping it creates the shelf-life dilemma. | Logistics & SCM Study Guide |
| TPM | Planned care against breakdown repair | Deferred maintenance returns hours now and raises breakdown odds daily. | SCPM session notes 1 to 18 |
| Capacity cushion, lead and lag | Capacity added ahead of or behind demand | Overtime is lag capacity. A third line is lead capacity. | Operations Strategy sessions 10 to 12 and capacity deck |
| NPV and payback | NPV = Σ CF ÷ (1 + r)^t - I | Every CapEx card. Released capacity counts only when it can be sold. | Operations Strategy sessions 17 to 18 |
| Expected loss and options | EL = P(event) × impact | Power backup, spares and second sources are options with a price. | Operations Strategy sessions 17 to 18 |
| Contribution and EBIT | Contribution = sales - variable cost | Unit economics: ₹110/kg material and ₹18/kg contribution. | SCPM Assignment 2, Case 5: Gharzi Chemicals |
| Visible saving, hidden cost | Visible saving - rework - overtime - credits | Cost cuts show today. Their ripple shows in other departments. | SCPM Assignment 1, Case 3: HotelServe Linen |
| People burden | Overtime, complaints, absence | Fatigue raises defects and slows lines. | SCPM Assignment 1, Case 3: HotelServe Linen |
| Incentive alignment | Reward the system result, not the local one | Bonus and scorecard dilemmas. | Supply Chain Planning slides (PPT MERGED) |
| Multi-skilling | Flexible people as flexible capacity | Cross-training lowers the cost of absence. | Operations Strategy sessions 10 to 12 and capacity deck |
| Statistical process control | UCL, LCL = mean ± 3 standard errors | A drift inside limits is still a signal. | Weeks 1 to 4 Master Study Guide |
| Diagnose before prescribing | Separate the symptom from the cause | Joint root-cause options cost time and remove defects. | The Inbound Maze caselet |
| Product mix and flexibility | Contribution moves with mix as well as volume | Line allocation trades tonnes against variant fill. | SCPM session notes 1 to 18 |
| Green logistics | Environmental cost inside the operating decision | Water reuse and reject routing. | Green Logistics reading |
| Cooperative or isolationist | Local optimum against chain optimum | Requests to other teams land in proportion to their trust. | Bullwhip effect debrief |
| Optimise the system, not machines | Trace each change to the next stage | The dependency web is this idea drawn live. | SCPM session notes 1 to 18 |
| Outlet COD | Load ÷ (dosing × aerator health) | Discharge above 250 mg/L is a breach. | [Assumption] |
| Regulatory compliance index | Falls with breaches, recovers slowly | Regulatory compliance is in the KPI library. The index is a game construct. | [Assumption] |

Numbers taken directly from the Gharzi Chemicals case: 6 blenders (2 dedicated, 4 variant), 22 hours a day, 26 days a month, 96 changeovers a month, 3.5 h to 1.8 h changeover, 85 kg to 45 kg loss, ₹14,000 to ₹9,000 cleaning cost, ₹110/kg material, ₹18/kg contribution, ₹9 L monthly effluent cost, ₹41 L project cost. The 10-day DSO follows the cash-to-cash example in the planning slides.

## 2. [Assumption] parameters

| Parameter | Value |
| --- | --- |
| Demand | 65 t a day, growing 8% over the run, ±6% noise |
| Rates | 0.64 t per blender hour, 1.77 t per line hour, 2 lines |
| Conversion and fixed cost | ₹12/kg and ₹5.6 L a day |
| Opening cash | ₹190 L, payment terms 9 days, 35% of supplier spend can be moved |
| Effluent | 1.05 KL per t blended, 6 KL per changeover, 122 KL a day capacity, 220 KL tank |
| COD limit | 250 mg/L. ETP chemistry is absent from the folder |
| Breakdowns | Daily odds rise 0.6 points for each health point below 74 |
| Inspection | Standard plan catches 78% of defects |
| Trust | Starts at 58. Requests land at 45% to 115% strength |
| Credit freeze | Goodwill below 35 adds 2 lead days and demands advance payment |
| CapEx | ₹160 L for the run, 30% down, live in 3 days, hurdle 12% |
| Score | Six categories follow the planning guide. The weights (25/20/15/15/15/10) are ours |
| Failure triggers | Cash at zero, compliance below 20, or five-day OTIF below 50% |
| Shocks | First on day 3, then closer together and up to 45% stronger |

Also [Assumption]: all option effects and sizes, trust changes, KPI targets, shock severities, and every CapEx project except the changeover redesign.

## 3. Dependency matrix

Rows cause, columns feel the effect.

| From / to | Stores | Procurement | Processing | Packaging | Quality | ETP | Admin |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Stores** | - | Late pay | Starvation |  |  | Rationing |  |
| **Procurement** | Credit freeze, Dock queue | - |  |  | Bad lots |  |  |
| **Processing** |  |  | - | Starvation | Off-spec | Washdown |  |
| **Packaging** | Lost receipts |  | Blocking | - | Seal defects |  | Overtime |
| **Quality** | Credit notes |  |  | Blocked lanes | - | Drained rejects |  |
| **ETP** |  |  | Throttle |  |  | - | Regulator risk |
| **Admin** |  |  | Power loss | Slow crews | Operator error | No aeration | - |

### Causal weights

| From | To | Driver | Effect | Weight | Unit | Basis |
| --- | --- | --- | --- | --- | --- | --- |
| Packaging | Quality | Line speed above rated | More seal and weight defects | 0.22 | defect pts per 1% speed | [Assumption] |
| Processing | Quality | Blend rate above rated | More off-spec batches | 0.18 | defect pts per 1% rate | [Assumption] |
| Processing | ETP | Changeovers | Washdown effluent | 6 | KL per changeover | SCPM Assignment 2, Case 5: Gharzi Chemicals |
| ETP | Processing | Holding tank above 85% | Blending is throttled | 1 | cap on t per day | [Assumption] |
| Quality | Packaging | Stock on QA hold above 30 t | Staging space blocked | 0.0035 | availability per t | Warehouse KPI library and Inward operations deck |
| Quality | ETP | Rejected batches | Drain and wash load | 4 | KL per t scrapped | SCPM Assignment 2, Case 5: Gharzi Chemicals |
| Stores | Procurement | Days paid beyond terms | Supplier goodwill falls | 0.62 | points per day late, per day | Supply Chain Planning slides (PPT MERGED) |
| Procurement | Stores | Goodwill below 35 | Advance payment, longer lead time | 2 | extra lead days | [Assumption] |
| Stores | Processing | Usable stock below plan | Blenders starve | 1 | t per t | SCPM session notes 1 to 18 |
| Processing | Packaging | WIP below line rate | Lines starve | 1 | t per t | SCPM session notes 1 to 18 |
| Packaging | Processing | WIP buffer full | Blending blocked | 1 | t per t | SCPM session notes 1 to 18 |
| Procurement | Quality | Incoming defect rate | Off-spec blends | 0.75 | defect pts per pt | Procurement & Strategic Sourcing Study Guide |
| Admin | Quality | Fatigue above 30 | Operator error | 0.035 | defect pts per point | SCPM Assignment 1, Case 3: HotelServe Linen |
| Admin | Packaging | Fatigue above 30 | Slower lines | 0.0022 | performance per point | [Assumption] |
| Admin | Processing | Power hours lost | Blenders down | 1 | h per h | [Assumption] |
| Admin | ETP | Power hours lost | Aeration stops | 0.03 | capacity per h | [Assumption] |
| Packaging | Admin | Overtime | Fatigue builds | 9 | points per full OT day | SCPM Assignment 1, Case 3: HotelServe Linen |
| Packaging | Stores | Shipment shortfall | Receipts fall 10 days later | 1 | x value shipped | Supply Chain Planning slides (PPT MERGED) |
| Quality | Stores | Defects reaching customers | Credit notes | 2.2 | x batch value | Operations Strategy sessions 13 to 15 |
| Procurement | Stores | Bulk ordering | Dock queue and cash tied up | 1 | t over put-away rate | Bullwhip effect debrief |
| ETP | Admin | Discharge above limit | Regulator exposure | 5.5 | compliance pts per breach day | [Assumption] |
| Stores | ETP | Cash below ₹60 L | Chemicals and spares rationed | 0.12 | dosing cut | [Assumption] |

Edges with weight 1 are structural: the stage function limits output directly.

## 4. Roles

| Role | Primary KPIs | Secondary KPIs | Standing settings |
| --- | --- | --- | --- |
| Production: Packaging | Packaging OEE (min 80%); OTIF (min 95%) | First pass yield; WIP ahead of lines; Stock on hold; Line health | Line speed; Line allocation; Preventive maintenance |
| Production: Processing | Blending OEE (min 77%); First pass yield (min 96%) | Changeover hours; Cost per kg; WIP ahead of lines; Blender health | Blend rate; Campaign length; Preventive maintenance |
| Quality Assurance | First pass yield (min 96%); Defects escaped (max 0.6 t) | Stock on hold; Lab queue; Cost of quality; Scrap rate | Inspection plan; Incoming inspection; Hold disposition |
| Stores & Accounts | Stock cover (min 2.5 d); Cash (min ₹150 L) | Cash-to-cash; Inventory accuracy; Dock queue; Overdue payables | Supplier payments; Dock crew; Cycle counting |
| Procurement | Purchase price variance (max 0%); Stock cover (min 2.5 d) | Supplier goodwill; Supply exposure; First pass yield; Working capital | Safety cover; Sourcing mix; Order pattern |
| Effluent Treatment (ETP) | Outlet COD (max 225 mg/L); Compliance index (min 75) | Holding tank; Treatment cost; Aerator health; Cash | Chemical dosing; Treatment shifts; Aerator maintenance |
| Admin | Crew fatigue (max 38); Cost per kg (max ₹138) | Compliance index; Power hours lost; Average peer trust; OTIF | Overtime policy; Contract labour; Power cover |

## 5. Plant score

| Category | Weight | Measured by |
| --- | --- | --- |
| Service | 25% | OTIF |
| Process quality | 20% | Yield and lowest-stage OEE |
| Cost | 15% | Cost per kg |
| Capital | 15% | Cash, cash-to-cash, overdue |
| Sustainability | 15% | Compliance and outlet COD |
| Risk and resilience | 10% | Exposure, asset health, goodwill |

The six categories follow the Supply Chain Planning guide. The weights are [Assumption].

## 6. CapEx projects

| Project | Cost | Base saving a year | Capacity released | Basis |
| --- | --- | --- | --- | --- |
| Changeover redesign on 4 variant blenders | ₹41 L | ₹121.2 L | 5.5 t a day | Gharzi Chemicals |
| Third packaging line | ₹118 L | ₹0 L | 24 t a day | [Assumption] |
| Automated ETP dosing and online COD | ₹46 L | ₹24 L | None | [Assumption] |
| Inline vision and checkweigher | ₹38 L | ₹42 L | 1.5 t a day | Cost of quality |
| Barcode WMS and dock scheduling | ₹32 L | ₹26 L | 1 t a day | Inward operations |
| Condition monitoring on critical assets | ₹34 L | ₹34 L | 3 t a day | TPM notes |
| Battery and DG auto-changeover | ₹30 L | ₹9 L | 0.8 t a day | Resilience notes |
| Supplier hub beside the plant | ₹26 L | ₹20 L | 0.5 t a day | VMI, bullwhip debrief |

Released capacity earns contribution only for tonnes that the next stage can handle and the market will take.

## 7. Balance check

Average final score, win rate and endings (d = finished, C = cash-out, R = regulatory shutdown, S = SLA breach) for scripted players on 20-day runs. Columns: middle option always, random, random with CapEx, first option, last option, worst option, look-ahead player with settings and CapEx.

```
role                       middle              random              random               first                last               worst                look
stores              74 w58% d11S1         76 w50% d12         78 w58% d12       76 w75% d11S1         59 w0% d7S5        46 w8% d2S10         87 w92% d12
procurement         69 w25% d10S2       66 w50% d10S2      68 w42% d9C2S1       48 w0% C8d3S1         78 w67% d12        38 w0% C11S1        90 w100% d12
processing            78 w75% d12       74 w50% d11S1         79 w75% d12        63 w17% d7S5         61 w0% d8S4        40 w0% S11d1        89 w100% d12
packaging             74 w42% d12        64 w17% d9S3       72 w58% d11S1         58 w8% d6S6        47 w0% d2S10          38 w0% S12        86 w100% d12
quality             78 w83% d11S1       70 w42% d10S2         77 w67% d12         53 w8% d3S9       70 w42% d11S1          41 w0% S12        90 w100% d12
etp               68 w25% d10R1S1      65 w33% d8R3S1        69 w33% d9R3        62 w17% d7S5          48 w0% R12        42 w0% R10S2         86 w92% d12
admin                 81 w92% d12         76 w58% d12         80 w75% d12       78 w83% d11S1         55 w8% d4S8         50 w0% S8d4        90 w100% d12
```
