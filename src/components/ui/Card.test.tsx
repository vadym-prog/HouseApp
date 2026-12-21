import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Card } from './Card';

describe('Card', () => {
  it('renders children with elevated, padding, and interactive classes', () => {
    const { container } = render(
      <Card elevated padding="lg" interactive>
        <span>Картка послуги</span>
      </Card>
    );

    expect(screen.getByText('Картка послуги')).toBeInTheDocument();
    const cardEl = container.firstChild as HTMLElement;
    expect(cardEl.className).toContain('elevated');
    expect(cardEl.className).toContain('paddingLg');
    expect(cardEl.className).toContain('interactive');
  });
});
