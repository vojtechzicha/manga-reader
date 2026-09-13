import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { EditChapterList, type SerializedChapter } from '@/components/manga/EditChapterList'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

vi.mock('@/app/(frontend)/actions/manga', () => ({
  markChapterAction: vi.fn(),
  hideChapterAction: vi.fn(),
  showAllChaptersAction: vi.fn(),
  markAllChaptersAction: vi.fn(),
  reorderChaptersAction: vi.fn(),
  resyncMangaAction: vi.fn(),
  dedupMangaAction: vi.fn(),
  deleteMangaAction: vi.fn(),
}))

function makeChapters(count: number): SerializedChapter[] {
  return Array.from({ length: count }, (_, i) => ({
    _id: `id-${i}`,
    mangaPath: 'manga',
    chapterPath: `manga/ch-${i}`,
    name: `Chapter ${i}`,
    index: i,
    finalIndex: i,
    newIndex: i,
    read: false,
    readAt: null,
    hidden: false,
    seen: true,
    lastUpdated: '2026-01-01T00:00:00.000Z',
  }))
}

/** The per-row checkboxes, excluding the header "select all" checkbox. */
function rowCheckboxes(): HTMLInputElement[] {
  return (screen.getAllByRole('checkbox') as HTMLInputElement[]).slice(1)
}

/** Click a checkbox the way a browser does, so modifier keys are carried. */
function clickCheckbox(el: HTMLInputElement, { shiftKey = false } = {}) {
  el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, shiftKey }))
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey }))
}

describe('EditChapterList selection', () => {
  beforeEach(() => {
    render(<EditChapterList chapters={makeChapters(5)} mangaSlug="test-manga" />)
  })

  afterEach(() => cleanup())

  it('selects the range between two checkboxes on shift+click', () => {
    const boxes = rowCheckboxes()

    clickCheckbox(boxes[0])
    clickCheckbox(boxes[4], { shiftKey: true })

    expect(rowCheckboxes().map((cb) => cb.checked)).toEqual([true, true, true, true, true])
    expect(screen.getByText('5 selected:')).toBeDefined()
  })

  it('selects the range when shift+clicking upwards', () => {
    const boxes = rowCheckboxes()

    clickCheckbox(boxes[3])
    clickCheckbox(boxes[1], { shiftKey: true })

    expect(rowCheckboxes().map((cb) => cb.checked)).toEqual([false, true, true, true, false])
  })

  it('replaces the previous range when shift+clicking again from the same anchor', () => {
    const boxes = rowCheckboxes()

    clickCheckbox(boxes[0])
    clickCheckbox(boxes[4], { shiftKey: true })
    clickCheckbox(rowCheckboxes()[2], { shiftKey: true })

    expect(rowCheckboxes().map((cb) => cb.checked)).toEqual([true, true, true, false, false])
  })

  it('toggles a single row when clicking a checkbox without modifiers', () => {
    const boxes = rowCheckboxes()

    clickCheckbox(boxes[2])
    expect(rowCheckboxes().map((cb) => cb.checked)).toEqual([false, false, true, false, false])

    clickCheckbox(rowCheckboxes()[2])
    expect(rowCheckboxes().map((cb) => cb.checked)).toEqual([false, false, false, false, false])
  })
})
