# Settings Guidance & Activity Deletion Confirmation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add contextual help text to the Insights settings inputs, and replace the silent activity delete with an inline confirmation row.

**Architecture:** All changes are confined to `src/pages/Settings.tsx`. No new dependencies, no type changes, no other files touched.

**Tech Stack:** React 19, Chakra UI v3, TypeScript

---

## Task 1: Add help text to Insights settings inputs

**Files:**
- Modify: `src/pages/Settings.tsx` (the "Insights settings" card, around lines 280–326)

Read the file first. Locate the `SimpleGrid` inside the "Insights settings" card. Each `Box` inside it has a label `Text` and an `Input`. Add a help `Text` below each `Input`.

**Correlation threshold — add below the Input:**

```tsx
<Text fontSize="xs" color="sage.400" mt={1}>
  How strong a pattern needs to be before it shows up. Lower values (0.2–0.3)
  surface more patterns. Higher values (0.5+) show only reliable ones.
  Default: 0.35.
</Text>
```

**Minimum sample size — add below the Input:**

```tsx
<Text fontSize="xs" color="sage.400" mt={1}>
  How many diary entries are needed before patterns are calculated. Lower =
  see patterns sooner but with less certainty. Default: 5.
</Text>
```

After editing, run `npx tsc -p tsconfig.app.json --noEmit` — expected: 0 errors.
Also run `npx eslint src/pages/Settings.tsx` — expected: 0 errors.

Report back: confirm both help texts are in place and both checks pass.

---

## Task 2: Add inline delete confirmation to activity rows

**Files:**
- Modify: `src/pages/Settings.tsx` (the `Settings` component state and activity list JSX)

### Step 1: Add `confirmingId` state

Inside the `Settings` component, after the existing `useState` declarations, add:

```tsx
const [confirmingId, setConfirmingId] = useState<string | null>(null)
```

### Step 2: Update `handleDeleteActivity`

The existing `handleDeleteActivity` immediately deletes. Change it to a two-step flow:

```tsx
const handleDeleteActivity = (id: string) => {
  if (confirmingId === id) {
    // Second click — confirmed, actually delete
    const next = activities.filter((activity) => activity.id !== id)
    onUpdateActivities(next)
    setConfirmingId(null)
  } else {
    // First click — enter confirmation state
    setConfirmingId(id)
  }
}

const handleCancelDelete = () => {
  setConfirmingId(null)
}
```

### Step 3: Update the activity row JSX

The current activity row renders a toggle switch + trash icon. Replace the `Flex` for each activity with a conditional that switches between the normal row and the confirmation state:

```tsx
{activities.map((activity) =>
  confirmingId === activity.id ? (
    /* Confirmation row */
    <Flex
      key={activity.id}
      direction="column"
      gap={2}
      p={3}
      borderRadius="lg"
      border="1px solid"
      borderColor="red.200"
      bg="red.50"
    >
      <Text fontSize="sm" fontWeight="500" color="sage.800">
        Delete <strong>{activity.label}</strong>?
      </Text>
      <Text fontSize="xs" color="sage.600">
        This activity will no longer appear in Insights. Your past entries are kept.
      </Text>
      <HStack gap={2}>
        <Button
          size="sm"
          variant="outline"
          colorPalette="sage"
          borderRadius="lg"
          onClick={handleCancelDelete}
        >
          Cancel
        </Button>
        <Button
          size="sm"
          colorPalette="red"
          borderRadius="lg"
          onClick={() => handleDeleteActivity(activity.id)}
        >
          Delete
        </Button>
      </HStack>
    </Flex>
  ) : (
    /* Normal row */
    <Flex
      key={activity.id}
      justify="space-between"
      align="center"
      gap={3}
      p={3}
      borderRadius="lg"
      border="1px solid"
      borderColor="sage.200"
      bg="sage.50"
    >
      <Text fontWeight="500">{activity.label}</Text>
      <HStack gap={3} align="center">
        <SwitchRoot
          checked={activity.isActive}
          onCheckedChange={(details) => {
            if (details.checked !== undefined) {
              handleToggleActivity(activity.id)
            }
          }}
          colorPalette="sage"
          size="md"
        >
          <SwitchHiddenInput />
          <SwitchControl>
            <SwitchThumb />
          </SwitchControl>
        </SwitchRoot>
        <IconButton
          onClick={() => handleDeleteActivity(activity.id)}
          size="sm"
          variant="ghost"
          colorPalette="red"
          aria-label="Remove activity"
        >
          <TrashIcon />
        </IconButton>
      </HStack>
    </Flex>
  ),
)}
```

### Step 4: Verify

Run `npx tsc -p tsconfig.app.json --noEmit` — expected: 0 errors.
Run `npx eslint src/pages/Settings.tsx` — expected: 0 errors.

Report back: confirm `confirmingId` state is added, both handlers are updated, the conditional row renders correctly, and both checks pass.
