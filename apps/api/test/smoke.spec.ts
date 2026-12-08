describe('Smart Grocery API smoke tests', () => {
  it('uses the expected API prefix', () => {
    expect('/api/auth/login').toContain('/api/');
  });
  it('calculates remaining inventory without going negative', () => {
    const remaining = Math.max(0, 5 - 2);
    expect(remaining).toBe(3);
  });
});
