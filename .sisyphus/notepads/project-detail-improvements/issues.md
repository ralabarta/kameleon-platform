# Issues - Project Detail Improvements

## Identified Issues

### 1. Duplicate Create WorkItem Button

- Location: `work-item-board.tsx` lines 137-140 and 154-157
- Both buttons do the same thing

### 2. Members Button Non-functional

- Location: `page.tsx` lines 116-119
- Only displays count, no action on click

### 3. Board Columns Dynamic Only

- Columns only appear if there are workItems with those states
- No predefined columns shown

### 4. Financials Not Loading

- `budget-chart.tsx` lines 111-121: Query commented out
- summary hardcoded to null

### 5. Settings Read-Only

- SettingsView component (lines 182-210) only displays data
