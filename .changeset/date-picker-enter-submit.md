---
'@oyinbayode/keyline': patch
---

Fix `DatePicker` in Firefox: pressing Enter in the input inside a form now submits the date that Enter commits, and invalid text blocks the submission with its message. Firefox submitted the form before the committed value and validity reached the inputs.
