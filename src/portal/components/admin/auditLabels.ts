/** Plain-language names for audit log actions, shared by the audit log and the dashboard. */
const actionLabels: Record<string, string> = {
  'company.create': 'Added company',
  'company.update': 'Edited company',
  'company.delete': 'Deleted company',
  'valuation.record': 'Recorded valuation',
  'opportunity.create': 'Published opportunity',
  'opportunity.update': 'Edited opportunity',
  'opportunity.close': 'Closed opportunity',
  'opportunity.reopen': 'Reopened opportunity',
  'investment_request.contacted': 'Marked request contacted',
  'investment_request.declined': 'Declined request',
  'investment_request.funded': 'Recorded cleared funds',
  'holding.exit': 'Exited holding',
  'capital_call.create': 'Issued capital call',
  'capital_call.paid': 'Confirmed capital call payment',
  'document.upload': 'Uploaded document',
  'document.delete': 'Deleted document',
  'document.download': 'Downloaded document',
  'investor.eligibility_approved': 'Approved investor',
  'investor.eligibility_rejected': 'Declined investor application',
  'auth.password_reset': 'Reset password by email',
  'auth.password_change': 'Changed password',
};

export const describeAction = (action: string) => actionLabels[action] ?? action.replace(/[._]/g, ' ');
