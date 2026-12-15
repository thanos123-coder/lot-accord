# Changes

## 0.2.0 · 15 December 2026

Added one-carton redirects that fit both residual storage and demand without splitting the surplus lot.

With five pens at A and room and demand for five at B, move the pens to B so A can take four folders. If B needs only four pens the move fails.

Added pairwise warnings when redirects reuse a carton, exceed shared storage or exceed a category request.

Two five-pack cartons sent to a site with six spaces conflict. Ten spaces remove that conflict unless the cartons exceed demand for one category.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Plan how charities could share indivisible lots of donated supplies without exceeding their stated storage limits. Includes offline editing, example inputs, CLI, result exports and automated checks.
