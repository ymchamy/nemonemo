// Trusted test helper: no Android or network access. Parent watchdog must reap it.
process.on('message', () => { setInterval(() => {}, 1000); });
