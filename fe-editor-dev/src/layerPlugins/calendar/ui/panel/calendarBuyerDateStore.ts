import { create } from 'zustand';

interface CalendarBuyerDateState {
  dates: Readonly<Record<string, string>>;
  setDate: (linkId: string, date: string | null) => void;
}

export const useCalendarBuyerDateStore = create<CalendarBuyerDateState>((set) => ({
  dates: {},
  setDate: (linkId, date) =>
    set(({ dates }) => {
      const { [linkId]: _previous, ...rest } = dates;
      return { dates: date ? { ...rest, [linkId]: date } : rest };
    }),
}));
