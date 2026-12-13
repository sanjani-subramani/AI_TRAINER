import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DisposeDialog from '../pages/crm/DisposeDialog';
import { useDialer } from '../pages/crm/dialerStore';

const post = vi.fn();
vi.mock('../api/client', () => ({
  get: vi.fn(async (url: string) =>
    url === '/crm/meta'
      ? {
          not_connected_reasons: ['Phone switched off', 'Did not answer', 'Do Not Disturb (DND) activated'],
          in_progress_tags: ['Hot', 'Warm', 'Cold', 'Other'],
          lost_tags: ['Not interested'],
          schemes: ['3x30'],
        }
      : [],
  ),
  post: (...a: unknown[]) => post(...a),
  errMsg: (e: any) => e?.message ?? 'error',
}));

function setup(callsRemaining: number) {
  post.mockReset();
  post.mockResolvedValue({ result: 'not_connected', calls_remaining: callsRemaining - 1, status: callsRemaining > 1 ? 'active' : 'void' });
  useDialer.setState({
    lead: { id: 7, code: 'L-107', name: 'Test Lead', phone: '9000000000', status: 'active', calls_remaining: callsRemaining },
    disposeOpen: true,
    lastDuration: 42,
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DisposeDialog />
    </QueryClientProvider>,
  );
}

describe('Dispose lead flow', () => {
  it('needs a reason before a not-connected call can be submitted', async () => {
    setup(3);
    const u = userEvent.setup();
    expect(screen.getByText('Was call connected?')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: /Not connected/ }));
    expect(screen.getByTestId('calls-remaining')).toHaveTextContent('3 call remaining');
    const submit = screen.getByRole('button', { name: /^Submit$/ });
    expect(submit).toBeDisabled();
    await u.click(await screen.findByLabelText('Did not answer'));
    expect(submit).toBeEnabled();
    await u.click(submit);
    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0][0]).toBe('/crm/leads/7/dispose');
    expect(post.mock.calls[0][1]).toMatchObject({ connected: 'no', reason: 'Did not answer', duration_sec: 42 });
  });

  it('warns on the last attempt', async () => {
    setup(1);
    await userEvent.setup().click(screen.getByRole('button', { name: /Not connected/ }));
    expect(screen.getByText(/the lead moves to Void/)).toBeInTheDocument();
  });

  it('In progress needs a tag and a follow-up date', async () => {
    setup(3);
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: /Yes connect/ }));
    await u.click(screen.getByText('In progress'));
    const submit = screen.getByRole('button', { name: /^Submit$/ });
    await u.click(await screen.findByText('Hot'));
    expect(submit).toBeDisabled();
    await u.type(screen.getByLabelText('Next follow up date'), '2099-01-01');
    expect(submit).toBeEnabled();
  });
});
