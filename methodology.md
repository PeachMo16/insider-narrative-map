# How to reproduce this revision

This is a second reading of a fixed sample from Quantum Computing Inc. (QUBT, issuer CIK 1758009). It separates three bodies of evidence.

* The [original CSVs, report and methodology](https://github.com/PeachMo16/insider-narrative-map/tree/ae0544c8d9e4a5e7a0deee1fbbc5c0e983b031e2) remain the historical baseline. The last sale in the sample is March 11, 2026.
* [Uncle Watch case 003](https://github.com/PeachMo16/uncle-watch/blob/5a9dc246ac43c23da67d73ba7b53d8b4d0bda757/cases/003-calendar/evidence.json), frozen as [case-003.json](data/case-003.json) under its [MIT license](data/uncle-watch-LICENSE), supplies sale dates, quantities, row indices and accession numbers. Its cutoff is September 4, 2026. The sample uses non-derivative S rows without a 10b5-1 indication. The absence of an indication cannot establish how a trade was planned.
* Manual readings of the linked SEC records supply the full Table I rows, completion announcements, close dates and quarterly figures. The last quarterly report here is the [September 30 Form 10-Q](https://www.sec.gov/Archives/edgar/data/1758009/000162828026072119/qubt-20260930.htm), [filed November 9, 2026](https://www.sec.gov/Archives/edgar/data/1758009/000162828026072119/0001628280-26-072119-index.html). The filing sample was not extended to November.

## What a reader could see that day

The replay covers 22 selected documents from a fixed research sample. It counts 12 Forms 4, four dated company releases, three completion reports on Form 8-K and three quarterly reports. A release and its accompanying filing are distinct documents even when published together. The dates are inclusive through the end of each day, including evening filings. The source list runs from March 25, 2025 through November 9, 2026. The slider begins one day earlier with an empty file.

The archive is a teaching exercise. Its selection reflects hindsight. A missing document here does not establish that no other source existed, and the ordering of entries within a day has no time-of-day meaning. The release date follows the date printed by QCi. For each filing, click the underlined date to inspect the EDGAR index. A trade enters this view only when its Form 4 enters the record.

| Document available | What it establishes in this sample |
|---|---|
| [LSI release, February 2](https://www.sec.gov/Archives/edgar/data/1758009/000121390026011452/ea027538301ex99-1_quantum.htm) | Completion announced. The release does not separately date the close. |
| [LSI 8-K, February 3](https://www.sec.gov/Archives/edgar/data/1758009/000121390026011452/ea0275383-8k_quantum.htm) | Item 2.01 explicitly dates the close to February 2. |
| [NuCrypt release](https://www.sec.gov/Archives/edgar/data/1758009/000121390026023896/ea028013801ex99-1.htm) and [8-K, March 5](https://www.sec.gov/Archives/edgar/data/1758009/000121390026023896/ea0280138-8k_quantum.htm) | QCi announces completion. Neither document gives the exact closing date. |
| [Roberts’ Form 4, March 11](https://www.sec.gov/Archives/edgar/data/1758009/000121390026026432/xslF345X05/ownership.xml) | The March 10 exercise and sale and the second sale on March 11 appear together. The first sale follows the announcement by five days. |
| [Q1 10-Q, May 11](https://www.sec.gov/Archives/edgar/data/1758009/000121390026054473/ea0289133-10q_quantum.htm) | Note 3 gives the March 4 closing date. The six-day gap from closing can now be calculated. |
| [NHanced 8-K, June 23](https://www.sec.gov/Archives/edgar/data/1758009/000121390026070872/ea0295466-8k_quantum.htm) | Item 2.01 explicitly confirms a June 22 close. |
| [Q2 10-Q, August 10](https://www.sec.gov/Archives/edgar/data/1758009/000162828026055218/qubt-20260630.htm) and [Q3 10-Q, November 9](https://www.sec.gov/Archives/edgar/data/1758009/000162828026072119/qubt-20260930.htm) | Each period’s figures enter on its filing date. |

The [source table](data/deals.csv) distinguishes announcement dates from the document that supports the exact closing date. The build resolves `close_source` to a filing date. [Replay code](scripts/replay.js) assembles the view from available documents, leaving out later comparisons and the original CSV. **Full review** switches to retrospective analysis, where dates are ordered by events and all documents are available. Returning to the replay restores the selected day. The standalone file contains the full public dataset so it can work offline.

## Separate five dates

1. **Event.** Use the acquisition completion date in Note 3. The LSI agreement, dated December 15, 2025, is a separate milestone. Read the [dated announcement](https://www.sec.gov/Archives/edgar/data/1758009/000121390025121746/ea0269686ex99-1_quantum.htm) and [filing index](https://www.sec.gov/Archives/edgar/data/1758009/000121390025121746/0001213900-25-121746-index.htm).
2. **Release.** Use the date printed on the company’s completion announcement. This establishes an instance of public disclosure, without claiming it was the earliest public mention. [deals.csv](data/deals.csv) links the exhibits and 8-K filing indexes. Blank agreement fields mean this review did not track that milestone.
3. **Transaction.** Use the date on each Table I row. Keep all sales even when a single filing spans multiple days.
4. **Filing.** Use the filing date from the accession metadata. For example, the [March 11 filing index](https://www.sec.gov/Archives/edgar/data/1758009/000121390026026432/0001213900-26-026432-index.htm) covers transactions beginning March 10. Rows on the same date have no execution times here.
5. **Quarterly follow-up.** A period end describes what the numbers cover. The later filing date tells us when that particular document entered the record. A retrospective note cannot recover an insider’s knowledge.

The [old event table](QUBT%20events.csv) is joined by headline to three corrections in [deals.csv](data/deals.csv). NHanced is a new entry. Other original events have not been re-audited.

## Join summaries to filings

Group the frozen sale rows by SEC accession. For each original transaction record require one and only one unused group matching all three conditions below.

* Filing dates match.
* The first **sale** date in the group matches the original trade date. An exercise might predate it.
* Sale quantities sum to the absolute value of the negative share count in the original entry.

The build also checks the reporting name, row date and quantity against the transcription in [table-i.csv](data/table-i.csv). Field `row` starts at 1. Uncle Watch’s `transactionIndex` starts at 0. [reconciliation.csv](data/reconciliation.csv) lists the SEC link for every accession. Field `legacy_row` starts at 1 after the CSV header. Eight filings contain one sale each. The other four contain two, two, three and five sales.

For each of the 31 Table I entries, `side` A adds common shares and D subtracts them. The transaction code is a separate field. In this sample M is exercise, A is grant and S is sale. The `basis` field uses D for direct and I for indirect. Balances are copied as printed. A zero can exclude options or other holdings. The filing-level `net` simply sums the signed amounts, with no assumption of one continuous beneficial ownership account. We do not count corresponding Table II option dispositions as another movement of common stock.

[Turmelle’s footnote 2](https://www.sec.gov/Archives/edgar/data/1758009/000121390025053554/xslF345X05/ownership.xml) specifically excludes options. [Fagenson’s footnote 1](https://www.sec.gov/Archives/edgar/data/1758009/000121390025088596/xslF345X05/ownership.xml) describes sales ending September 12, but the last 5,000 shares appear in the September 15 row. The timeline preserves the transaction dates and leaves the discrepancy visible.

## What the sale proceeds can cover

In [Roberts’ Form 4](https://www.sec.gov/Archives/edgar/data/1758009/000121390026026432/xslF345X05/ownership.xml), Table I shows a 400,000-share exercise at $6.85, implying $2,740,000 at that strike. Footnote 1 links the sales to exercise costs, withholding and fees. Footnote 2 gives a range of $7.8500–$7.8550. Even pricing all 78,262 shares at the high end gives **at most $614,748.01** gross. Those two sales alone cannot cover that full strike amount. This is an arithmetic bound. The filing does not give a complete settlement statement, so the funding mechanism remains open. The old CSV’s transaction values have not been verified or substituted into this calculation.

## Follow three acquisitions

The primary inputs are [reports.csv](data/reports.csv) and [contributions.csv](data/contributions.csv). For each linked 10-Q, read **Note 3, Acquisitions**, under each acquired company’s name. Take the revenue and operating result since closing. Then read **Management’s Discussion and Analysis, Results of Operations, Revenue** for the consolidated quarterly figures and the contribution from acquisitions. Do not use the pro forma scenario that assumes an earlier closing date.

| Period end | Filing date | Source |
|---|---|---|
| 2026-03-31 | 2026-05-11 | [Q1 10-Q](https://www.sec.gov/Archives/edgar/data/1758009/000121390026054473/ea0289133-10q_quantum.htm) |
| 2026-06-30 | 2026-08-10 | [Q2 10-Q](https://www.sec.gov/Archives/edgar/data/1758009/000162828026055218/qubt-20260630.htm) |
| 2026-09-30 | 2026-11-09 | [Q3 10-Q](https://www.sec.gov/Archives/edgar/data/1758009/000162828026072119/qubt-20260930.htm) |

Amounts use USD millions. NuCrypt’s Q1 revenue of $18,000 becomes 0.018 and its operating loss of $152,000 becomes −0.152. Missing periods before closing are left blank. For the first quarter of ownership we show the contribution since close. For subsequent quarters we difference successive cumulative figures, rounding to the less precise input. This assumes comparable reporting across consecutive quarters. Reclassifications could affect that estimate. Consolidated quarterly revenue share uses the acquisition total **directly** disclosed for the three-month period divided by consolidated revenue for those same months.

The individual estimates for Q3 sum to $8.8M. Agreement to the nearest $0.1M is a consistency check. It cannot recover figures more precise than the disclosures. The periods for NHanced run from June 22 to June 30 and from June 22 to September 30. An extra full quarter in the accounts changes the amount included even if daily activity stays flat.

### What would count as follow-up evidence?

| Statement at closing | Observable here | Evidence still needed |
|---|---|---|
| [LSI](https://www.sec.gov/Archives/edgar/data/1758009/000121390026011452/ea027538301ex99-1_quantum.htm) would add annual revenue | A partial year of revenue and operating losses | A full comparable year, including costs |
| [NuCrypt](https://www.sec.gov/Archives/edgar/data/1758009/000121390026023896/ea028013801ex99-1.htm) would help commercialize quantum communications at scale | Revenue after closing | Shipments, adoption, unit costs or another direct measure of scale |
| [NHanced](https://www.sec.gov/Archives/edgar/data/1758009/000121390026070872/ea029546601ex99-1.htm) would expand US manufacturing capability | A partial Q2 and a full Q3 of revenue | Comparable output, utilization or capacity measures |

## Verification boundary

`python3 -B scripts/build.py --check` compares the checked-in outputs to a fresh in-memory build. `python3 -B -m unittest discover -s scripts -v` checks the joins, quantities, dates, report periods and self-contained HTML. The code verifies local consistency and detects a changed Uncle Watch snapshot. It cannot certify manual transcription or detect later amendments on EDGAR. To audit a row, open its accession link and check Table I and its numbered notes.

`node --test scripts/replay.test.mjs` checks the embedded filter on every day, including the day before each disclosure. With jsdom already installed, `node scripts/dom.mjs` checks language switches, evidence links and both counting modes. With Playwright and its browser installed, `node scripts/browser.mjs` exercises four viewport widths offline. Neither is required to build or view the exhibit.
