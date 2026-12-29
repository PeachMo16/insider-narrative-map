# Insider Narrative Map

Replay SEC disclosures by date. What was public when an insider sold shares?

**[Replay disclosures](https://peachmo16.github.io/PeachMo16/try/insider/index.html?lang=en)** · [Review 3 corrections](#three-corrections) · [中文](https://peachmo16.github.io/PeachMo16/try/insider/index.html?lang=zh)

<a href="https://peachmo16.github.io/PeachMo16/try/insider/index.html?lang=en"><img src="docs/cover.svg" width="620" alt="Compare the date of a trade with the date it became public"></a>

Choose a sample ticker or [import your own timeline](https://peachmo16.github.io/PeachMo16/try/insider/index.html?lang=en#import). In the **22-document example**, select **Next disclosure** to see what changed on March 11.

**[December replay](https://peachmo16.github.io/PeachMo16/try/insider/index.html?lang=en#december)** · [中文](https://peachmo16.github.io/PeachMo16/try/insider/index.html?lang=zh#december) · Did the company file on the day it announced its agreement? Compare the release with the SEC record.

<details>
<summary><b>Which document settles the date? · 哪份文件才写明交割日？</b></summary>

The CFO of Quantum Computing Inc. (QUBT) sold shares on March 10, 2026, **five days after the announcement**. The March 11 filing revealed the sale. The closing date was still missing from the record.

| Public by | What the document adds |
|---|---|
| March 5 | Quantum Computing Inc. [announces completion](https://www.sec.gov/Archives/edgar/data/1758009/000121390026023896/ea028013801ex99-1.htm). Neither the release nor the [8-K](https://www.sec.gov/Archives/edgar/data/1758009/000121390026023896/ea0280138-8k_quantum.htm) gives the exact closing date. |
| March 11 | [Roberts’ Form 4](https://www.sec.gov/Archives/edgar/data/1758009/000121390026026432/xslF345X05/ownership.xml) reports sales on March 10 and 11. |
| May 11 | [Note 3 of the Q1 report](https://www.sec.gov/Archives/edgar/data/1758009/000121390026054473/ea0289133-10q_quantum.htm) dates the closing to **March 4**, six days before the first sale in this form. |

</details>

## Three corrections

The [revised table](data/deals.csv) separates closing dates from announcement dates. These three entries changed from the [original event table](QUBT%20events.csv).

| QUBT event | Original CSV | Revised date | Evidence |
|---|---|---|---|
| Luminar Semiconductor (LSI) agreement announced | 2025-12-17 | **2025-12-15** | [Agreement release](https://www.sec.gov/Archives/edgar/data/1758009/000121390025121746/ea0269686ex99-1_quantum.htm) |
| LSI closed | 2026-02-01 | **2026-02-02** | [Completion release](https://www.sec.gov/Archives/edgar/data/1758009/000121390026011452/ea027538301ex99-1_quantum.htm) and [February 3 8-K, Item 2.01](https://www.sec.gov/Archives/edgar/data/1758009/000121390026011452/ea0275383-8k_quantum.htm) |
| NuCrypt closed | 2026-03-31 | **2026-03-04** | [Q1 10-Q, Note 3](https://www.sec.gov/Archives/edgar/data/1758009/000121390026054473/ea0289133-10q_quantum.htm) |

<details>
<summary><b>How did the NuCrypt correction change the timeline?</b></summary>

The original table used March 31, the quarter end, for the closing. The reason for that choice is unclear. It put the first sale in [Roberts’ Form 4](https://www.sec.gov/Archives/edgar/data/1758009/000121390026026432/xslF345X05/ownership.xml) **21 days before** closing. With the corrected date, that sale falls **six days after** closing.

</details>

## Explore the evidence

[Method and sources](methodology.md) · [Full timeline](https://peachmo16.github.io/PeachMo16/#timeline) · [Download offline](https://github.com/PeachMo16/insider-narrative-map/raw/refs/heads/main/docs/timeline.html?download=1)

<details>
<summary><b>How did Roberts sell 78,262 shares and end up with more?</b></summary>

The [March 11 Form 4](https://www.sec.gov/Archives/edgar/data/1758009/000121390026026432/xslF345X05/ownership.xml) shows Christopher Bruce Roberts acquiring 400,000 common shares by exercise on March 10, selling 68,902 that day and selling 9,360 the next. In **Sales only**, that’s **−78,262** shares. In **Full Table I**, the same filing shows **+321,738**. Footnote 1 connects the sales to exercise costs, withholding and brokerage fees. [The amounts leave a further question open](methodology.md#what-the-sale-proceeds-can-cover).

Each of the 12 entries in the [original transaction CSV](QUBT%20transactions.csv) matches a distinct Form 4 in [Uncle Watch case 003](https://github.com/PeachMo16/uncle-watch/tree/5a9dc246ac43c23da67d73ba7b53d8b4d0bda757/cases/003-calendar). The 20 sale rows total **2,495,615 shares**. Counting the other 11 Table I rows changes the picture. Six filings show a net decrease in common shares, three show no change and three show a net increase. These counts describe this fixed sample only.

[Compare the 12 filings](data/reconciliation.csv) · [Inspect all 31 rows](data/table-i.csv) · [Check deal dates](data/deals.csv)

</details>

<details>
<summary><b>How much of Q3 revenue came from each acquisition?</b></summary>

QCi announced [NHanced](https://www.sec.gov/Archives/edgar/data/1758009/000121390026070872/ea029546601ex99-1.htm) on June 23 after closing on June 22. In Q3 the company attributed **$8.8M of $9.5M** in revenue to acquisitions, roughly **93%**.

| USD millions | Revenue through June, since close | Revenue through September, since close | Implied Q3 revenue | Operating result through September, since close |
|---|---:|---:|---:|---:|
| LSI | 8.1 | 12.8 | ≈ 4.7 | −6.6 |
| NuCrypt | 0.4 | 0.7 | ≈ 0.3 | −0.1 |
| NHanced | 0.1 | 3.9 | ≈ 3.8 | −2.6 |

Subtracting rounded amounts in Note 3 of the [June](https://www.sec.gov/Archives/edgar/data/1758009/000162828026055218/qubt-20260630.htm) and [September](https://www.sec.gov/Archives/edgar/data/1758009/000162828026072119/qubt-20260930.htm) reports gives three estimates that add to the reported $8.8M. The $17.4M in the same September report covers nine months. The operating results above start on three different closing dates. None of these figures alone establishes product adoption or manufacturing efficiency.

[Quarterly figures and filing dates](data/reports.csv) · [Cumulative amounts by deal](data/contributions.csv)

</details>

<details>
<summary><b>Sources, limits and the first edition</b></summary>

[Interactive file](docs/timeline.html) · [Replay code](scripts/replay.js)

The timeline draws from 22 selected documents. A trade appears on its Form 4 filing date. A quarterly figure appears when that report is filed. Dates include after-hours filings and give no intraday order. The sample may omit other public sources.

The last sale here is March 11, 2026. The acquisition follow-up runs through the November 9 quarterly filing. Full review compares event dates across the whole archive. The timeline works offline, and source links need a connection.

The [first edition](https://github.com/PeachMo16/insider-narrative-map/tree/ae0544c8d9e4a5e7a0deee1fbbc5c0e983b031e2) remains available for comparison. Its root CSVs, [PDF](QUBT%20case%20study.pdf) and [price graphic](QUBT_insider_sold_before_peak_social.png) are historical material. Their other events, prices, ownership labels and background claims were outside this revision.

</details>

<details>
<summary><b>Rebuild and test offline</b></summary>

The offline build uses Python 3.9 or later and its standard library. Node.js 18 or later runs an additional check of every date in the replay. Run from the repository root.

```sh
python3 -B scripts/build.py
python3 -B scripts/build.py --check
python3 -B -m unittest discover -s scripts -v
node --test scripts/replay.test.mjs
```

</details>

For research only. These records cannot establish what anyone knew or why they traded.
