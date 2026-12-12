import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import FeaturedHeroCarousel from '../src/components/FeaturedHeroCarousel.jsx';

const first = {
  id: 1, name: 'City Jazz Night', venue: 'Riverside Hall', category: 'Music',
  eventDate: '2099-12-21T19:30:00Z', ticketPrice: '19.99', seatsAvailable: 12,
};
const second = { ...first, id: 2, name: 'Closing Night' };
const third = { ...first, id: 3, name: 'Winter Encore' };

function hero(events = [first, second]) {
  return <FeaturedHeroCarousel events={events} onOpen={() => {}} />;
}

function advanceTime(milliseconds) {
  act(() => { vi.advanceTimersByTime(milliseconds); });
}

function expectSlide(carousel, event) {
  expect(within(carousel).getByRole('heading', { name: event.name })).toBeVisible();
  expect(within(carousel).getByRole('button', { name: 'Show ' + event.name })).toHaveAttribute('aria-current', 'true');
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('advances every 4.5 seconds, pauses on hover, and wraps back to the first event', () => {
  render(hero());
  const carousel = screen.getByRole('region', { name: 'Featured events' });
  expectSlide(carousel, first);
  advanceTime(4499);
  expectSlide(carousel, first);
  advanceTime(1);
  expectSlide(carousel, second);

  advanceTime(1500);
  fireEvent.mouseEnter(carousel);
  advanceTime(9000);
  expectSlide(carousel, second);
  fireEvent.mouseLeave(carousel);
  advanceTime(2999);
  expectSlide(carousel, second);
  advanceTime(1);
  expectSlide(carousel, first);
});

test('manual arrow and dot navigation restart the timer while keyboard focus stays on the control', () => {
  render(hero([first, second, third]));
  const carousel = screen.getByRole('region', { name: 'Featured events' });
  const next = within(carousel).getByRole('button', { name: 'Next featured event' });

  advanceTime(4000);
  next.focus();
  fireEvent.click(next);
  expect(next).toHaveFocus();
  expectSlide(carousel, second);
  advanceTime(4499);
  expectSlide(carousel, second);
  advanceTime(1);
  expectSlide(carousel, third);

  advanceTime(4000);
  const dot = within(carousel).getByRole('button', { name: 'Show ' + first.name });
  dot.focus();
  fireEvent.click(dot);
  advanceTime(4499);
  expectSlide(carousel, first);
  advanceTime(1);
  expectSlide(carousel, second);
});

test('resets to the first slide whenever the featured event count changes', () => {
  const { rerender } = render(hero([first, second, third]));
  const carousel = screen.getByRole('region', { name: 'Featured events' });
  fireEvent.click(within(carousel).getByRole('button', { name: 'Show ' + second.name }));
  rerender(hero([first, second]));
  expectSlide(carousel, first);

  advanceTime(4500);
  expectSlide(carousel, second);
  rerender(hero([first]));
  advanceTime(9000);
  expect(within(carousel).getByRole('heading', { name: first.name })).toBeVisible();
  expect(within(carousel).queryByRole('button', { name: 'Next featured event' })).toBeNull();
  rerender(hero([]));
  expect(carousel).not.toBeInTheDocument();
});
