/**
 * Artillery processor: unique user per scenario for registration-heavy tests.
 */

function prepareUser(context, events, done) {
  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  context.vars.uniqueId = id;
  context.vars.username = `load_${id}`;
  context.vars.email = `load_${id}@example.com`;
  context.vars.password = 'LoadTestPass123!';
  return done();
}

module.exports = { prepareUser };
