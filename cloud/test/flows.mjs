export const flows = [
  async (page, click, see) => {
    await click("Hold ES-18");
    await see("Quarantined ES-18");
    await click("Release ES-18");
    await click("Issue stock");
    await see("Issued 18");
    await click("Receive");
    await page.getByLabel("Lot code").fill("ES-25");
    await click("Receive stock");
    await see("Received 1");
  },
];
