# Page template

Every comparison page fills this structure. The order is set by how an answer
engine reads a document and by how a buyer skims one, which turn out to be
close to the same order.

## Front matter

```yaml
---
title: 'Profound vs Peec AI vs Otterly for a Swedish SME'
pageType: head-to-head        # boundary | ladder | head-to-head | roundup | alternatives
area: 2                        # 1..6, the service area
alternativeType: B             # A..F, see segmentation.md
tier: T1                       # T0..T4
decision: 'Which AI visibility tracker fits a team of 15 selling in Swedish'
locales: [sv, en]
published: 2026-09-14
verified: 2026-09-14
refreshDue: 2026-12-13         # 90 days for tools, 180 for agencies and boundaries
competitors:
  - name: Profound
    source: https://tryprofound.com/pricing
    verified: 2026-09-14
  - name: Peec AI
    source: https://peec.ai/pricing
    verified: 2026-09-14
criteria: [price, engines covered, prompt volume, seats, Swedish coverage, export]
corrections: hej@torn.studio
---
```

`criteria` is filled before the table. `verified` is what the page displays;
`published` is for the reader's sense of age.

## The body

### 1. The answer, in the first fifty words

One paragraph that answers the title question outright, naming the winner for
the most common case and the condition that changes the answer. A model quoting
this page will quote this paragraph, so it has to stand alone with no pronouns
pointing backwards and no setup.

### 2. Who this page is for

Two sentences. Company size, market, language, the trigger that sent the reader
looking. A reader who fails this test leaves quickly, which is the point.

### 3. The criteria, stated before the table

The list from the front matter, each with a sentence on why it belongs and how
it was measured. This block is what separates a comparison from a sales page,
and it goes above the table where the sceptical reader looks first.

### 4. The table

Plain HTML, crawlable with no JavaScript, one row per option, one column per
criterion. The studio holds a row like everybody else. Every factual cell that
came from a source gets a footnote marker tying it to the front matter.

Long tables scroll inside their own container. An image of a table is worth
nothing to the engine that has to quote it.

### 5. Each option in a paragraph

One short section per option. What it is, who runs it, the case it fits, the
case it fails. Same length for each, same structure for each. Asymmetry here is
the tell that the page is advocacy, and readers count paragraphs.

### 6. Choose them if

The section rule 4 requires. Per competitor, at least two real reasons, written
to persuade somebody to leave. Where a competitor is a better fit for a
recognisable buyer, that buyer is described precisely enough to recognise
themselves.

### 7. Choose us if

The same treatment, the same length, the same specificity. Prices, weeks,
deliverables. No adjectives that the competitor sections do without.

### 8. What we are weak at

Two or three genuine limits. A four-person studio has real ones: capacity,
procurement paperwork, out-of-hours cover, breadth against a hundred-person
agency. Naming them costs nothing with buyers who would have found out anyway,
and it buys the credibility that carries sections 1 and 7.

### 9. FAQ

Six to ten questions in the exact phrasing buyers use, each answered in two to
four sentences that stand alone. Swedish pages carry Swedish phrasings, written
fresh in the language.

Each answer is a self-contained quotable unit. An answer beginning with `It
does` has thrown away its citation.

### 10. Method and dates

How the data was gathered, when, by whom, and what the refresh date is. Trials
run, plans purchased, documentation read, vendors contacted. Two paragraphs.

### 11. Change log

Dated entries for every correction and refresh. The record that rule 9 promises.

## Markup

`Article` plus `FAQPage` on every page. `ItemList` on roundups. `Product` or
`Service` where a price is stated. The comparison table gets a caption naming
the market and the date, so a quoted fragment carries its own scope.

## Writing rules that apply throughout

One claim per sentence, because a model quotes sentences. Numbers where a
competitor page would put an adjective. Dates attached to anything that moves.
Full product and vendor names on first use in every section, since a section may
be quoted alone. The market named on the page, because `best` means little and
`best for a Swedish SME selling in Swedish` means something a model can match to
a prompt.
