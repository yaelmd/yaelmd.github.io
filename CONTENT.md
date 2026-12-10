# Updating the website

The three website pages read their changing content from the files in `content/`.
You do not need to edit the HTML pages for routine updates.

## Recent highlights

Edit `content/highlights.txt`. Put the newest item first and use one line per item:

```text
April–June 2027 | I’ll be visiting the University of Cambridge.
```

Lines beginning with `#` are comments and are not shown on the site.

## Links

In `highlights.txt` and `teaching.txt` you can add a link with Markdown syntax,
`[link text](https://address)`:

```text
September 2026 | Presented [our paper](https://arxiv.org/abs/xxxx) at ECML Workshops
```

Only `https://`, `http://` and `mailto:` addresses are turned into links.

## Publications

Paste standard BibTeX entries into `content/publications.bib`. Publications are
automatically ordered by year. The `title`, `author`, and `year` fields are used;
`journal` or `booktitle`, `volume`, `number`, and `pages` are shown when present.
To make the paper title a link, add a `url` field (for example a PDF or arXiv link)
or a `doi` field; if both are present, `url` is used:

```bibtex
  doi={10.1038/s41586-024-07930-y},
  url={https://arxiv.org/abs/2410.xxxxx},
```
Every entry appears on the Publications page, and the search field automatically
matches its title, authors, venue, year, and other displayed citation text.

## Teaching

Edit `content/teaching.txt`. Use one line per course:

```text
category | period | title | optional detail
```

For example:

```text
Other courses | 2026 | Python programming | Samsung Innovation Campus IoT Diploma
```
