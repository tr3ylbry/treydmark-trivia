# Stage 2I | Visible references | 2026-12-21

Compare frozen final 2H (8c9e14348a94) with the frozen candidate. Follow
[2F gate and rubric](../clauses/PROTOCOL.md) and [2H review](../replacements/PROTOCOL.md).
Preselect 24 English Wikipedia pages, including six small places and an
ambiguous title. Check page IDs against all 342 previous IDs. Keep refusals
and redirects. No tuning, substitution or pooling. Freeze before reading
extracts or prompts. Mix all levels by prompt hash, review visible title,
section, type and blank before answers. Assistant only. After inspection
these are regression pages. No Stage 3 implementation here.

Measure the new visible-reference detector on **all original 2H Hard
slots**, before 2I swaps, against editorial S (missing or unresolved
person, group, object, event or antecedent). Count TP, FP, FN and TN and
report precision and recall by order. Ambiguous answer boundaries or time
alone are not S. Measure whether an eligible unused alternative fits the
other four original slots, separately from whether a swap actually ran
after competing swaps. Report true detections and false alarms separately.
Availability is conditional on the screened selection pool and history;
it does not imply editorial quality. Measure actual added/displaced A and S
and verify the original prompt IDs. Preserve the same quality decision.
