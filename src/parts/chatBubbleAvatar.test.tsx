import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ChatBubble } from './components/ChatBubble';
import { WebbeeAvatar } from './components/WebbeeAvatar';

describe('the assistant face beside an answer (0.8.8)', () => {
  it('is Webbee by default', () => {
    const { container } = render(<ChatBubble role="assistant" content="hi" />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/icons/webbee.png');
    expect(img?.getAttribute('alt')).toBe('Webbee');
  });

  it('is the host assistant when it passes its own', () => {
    const { container } = render(
      <ChatBubble role="assistant" content="hi" avatar={<WebbeeAvatar size="sm" src="/a/nova.png" name="Nova" />} />,
    );
    const imgs = container.querySelectorAll('img');
    expect(imgs.length).toBe(1);
    expect(imgs[0].getAttribute('src')).toBe('/a/nova.png');
    expect(imgs[0].getAttribute('alt')).toBe('Nova');
  });

  it('keeps the place empty when showAvatar is off', () => {
    const { container } = render(
      <ChatBubble role="assistant" content="hi" showAvatar={false} avatar={<WebbeeAvatar src="/a/nova.png" name="Nova" />} />,
    );
    expect(container.querySelector('img')).toBeNull();
  });
});
