# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Software engineers and AI architects preparing for Anthropic's **CCAR-F (Foundations)** and **CCAR-P (Professional: 2026-12-07 revision)** certifications, studying primarily on mobile during commutes, coffee breaks, or evening desk sessions.

## Product Purpose

Deliver a problem-driven, offline-capable mobile PWA (`ccar-study-hub`) where learners drill scenario-based architecture questions, immediately understand **why every wrong choice breaks in production (`failureMechanism`)**, jump in one tap to 3-minute mini-lectures, and track domain/task-statement mastery.

## Positioning

Unlike generic flashcard apps, every question teaches deterministic architectural judgment (Hooks/gates over prompts, minimal effective first moves, context separation) by pairing scenario-based questions with per-choice production failure mechanisms and instant 3-minute mini-lectures.

## Operating Context

- Offline-first mobile PWA installed to iOS/Android Home Screen via GitHub Pages (`/ccar-study-hub/`).
- Thumb-operated 4-tab bottom navigation (`演習` / `復習` / `講義` / `進捗`) with exam switcher (`CCAR-F` / `CCAR-P`) and Light/Dark mode toggle.
- Local-only persistence (`localStorage`) with JSON export/import for feeding weakness logs back into AI question generation.

## Capabilities and Constraints

- Static content bundled at build time via `import.meta.glob` (no backend API calls).
- Supports single-select and multi-select questions, timed mock exams, spaced-repetition review (0/1/3/7/14 days), Markdown mini-lectures with read status, and domain/task-statement analytics.
- Minimum 48px touch targets, `env(safe-area-inset-bottom)` support, Japanese readability (`Noto Sans JP` + `tabular-nums`), and `prefers-reduced-motion` support.

## Brand Commitments

- Name: **CCAR Study Hub**
- Visual direction chosen by user: **Warm Editorial Studio** (Anthropic-inspired warmth, tactile field-notebook craft, crisp architectural hierarchy) with full **Light & Dark mode toggle**.
- Workflow preference: **comp-first** (generate and approve visual concepts before implementation).

## Product Principles

1. **Failure-first clarity**: After answering, every choice's `failureMechanism` must be scannable without visual clutter or truncation.
2. **Tactile momentum**: Interactions feel physical, responsive, and rewarding—never sterile or bureaucratic.
3. **Editorial legibility**: Long Japanese scenario questions and Markdown mini-lectures read like a well-typeset monograph, not a cramped form.
4. **Thumb-first ergonomics**: Core actions (select, submit, flag, jump to lecture, next) live effortlessly within thumb reach.
