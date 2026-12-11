# Oman VAT & Corporate Tax Calculator

This static web app provides two responsive calculators, an Oman VAT registration check, and Copy, Print, and WhatsApp summaries. Calculations run in the browser. Selecting Share on WhatsApp opens WhatsApp with the current summary and lets you choose the recipient before sending.

- Oman is the default. Standard VAT presets include Oman and UAE at 5%, Bahrain at 10%, and Saudi Arabia at 15%. Qatar and Kuwait return a separate VAT-not-implemented status. Review rates and applicability before publication.
- VAT supports inclusive and exclusive estimates on one amount. Zero-rated and exempt remain distinct treatments with the same arithmetic. The caller must determine the applicable treatment for the supply.
- The Oman registration helper compares user-computed eligible supplies for the current month plus the prior 11 months and the current month plus the next 11 months. Article 55 uses “exceeds,” so an exact OMR 38,500 is surfaced separately. This helper does not determine registration liability or handle nonresident or special rules.
- Oman income tax uses a standard 15% rate or a 3% estimate after confirmed small-enterprise eligibility. It accepts accounting profit, add-backs and prequalified prior losses. Unused input losses represent arithmetic only. The generally applicable five-year rule has exceptions, and age, eligibility and further adjustments need to be verified outside the estimate.
- Filing reminders return the ordinary window of four months at 15% and three months at 3% after tax year end. They do not compute a jurisdiction-specific calendar due date or account for extensions.
- Decimal inputs are strings. OMR and BHD use three minor-unit digits, with two for AED and SAR. Estimates round half up at the currency minor unit. Invoice-level or line-level rounding policies can differ.

These calculations are estimates for planning. Use official guidance or a qualified adviser for filing, eligibility and unusual tax situations.

## Sources checked 11 December 2026

- Oman rates and income tax filing. [Tax Authority rates](https://tms.taxoman.gov.om/portal/tax-rate) and [Income Tax FAQs](https://tms.taxoman.gov.om/portal/web/taxportal/income-tax-faqs)
- Oman VAT threshold. [Tax Authority registration guidance](https://tms.taxoman.gov.om/portal/registration) and [VAT Law Articles 55 and 56](https://tms.taxoman.gov.om/portal/documents/20126/1414820/VAT%2BLaw%2B.pdf/9cbe8926-066b-d48d-2b7f-14f41b4c19a8?download=true)
- Oman losses. [Tax Authority carry-forward guidance](https://tms.taxoman.gov.om/portal/carrying-forward-losses)
- GCC VAT rates and implementation. [UAE Government VAT guidance](https://u.ae/en/information-and-services/finance-and-investment/taxation/vat/valueaddedtaxvat), [Saudi ZATCA overview](https://zatca.gov.sa/en/RulesRegulations/VAT/Pages/About-VAT.aspx), and [IMF GCC VAT comparison](https://www.imf.org/-/media/files/publications/books/2026/english/tmenaea.pdf#page=156)

## Run locally

Serve this directory over HTTP with any static file server. For example, run `python -m http.server 8000` from this directory, then open `http://localhost:8000/`. The page uses native JavaScript modules, which need to be served over HTTP or HTTPS.

Run `node --test` from this folder for the nine calculation tests. Browser smoke checks exercised the app under a repository-style subpath at 320, 390, and 1440 px, including keyboard tabs, copying to the browser clipboard, and generating the print view as a PDF.

For GitHub Pages, publish this directory as the repository root. All asset and module references are relative.



## Author and license

Built by [Faijas Thacharakkal](https://itsmefaijas.com/) · Co-founder at [AutoTechServe](https://autotechserve.com/). MIT licensed.
