import { createContext, use } from 'react';

/** What the editable texts of the review step need from the page */
export interface ReviewApi {
  /** What is wrong in a field, by its path; the field is marked until the teacher fixes it */
  problems: ReadonlyMap<string, string>;
  /** A text was edited: its path and what it says now */
  edit: (path: string, text: string) => void;
  /** A message of the sorting game was turned into a red flag, or back */
  toggleFlag: (path: string) => void;
}

export const ReviewContext = createContext<ReviewApi | null>(null);

/** Inside the review step */
export function useReview(): ReviewApi {
  const value = use(ReviewContext);
  if (!value) throw new Error('useReview() must be used inside the review step');
  return value;
}
