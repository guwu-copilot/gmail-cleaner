const { google } = require("googleapis");
const { authenticate } = require("@google-cloud/local-auth");

const SCOPES = ["https://www.googleapis.com/auth/gmail.modify"];

async function main() {
  const auth = await authenticate({
    scopes: SCOPES,
    keyfilePath: "./credentials.json",
  });

  const gmail = google.gmail({
    version: "v1",
    auth,
  });

  let totalDeleted = 0;

  while (true) {
    const res = await gmail.users.messages.list({
      userId: "me",
      q: "category:promotions",
      maxResults: 500,
    });

    if (!res.data.messages) break;

    const ids = res.data.messages.map(m => m.id);

    await gmail.users.messages.batchDelete({
      userId: "me",
      requestBody: { ids }
    });

    totalDeleted += ids.length;
    console.log("Deleted:", totalDeleted);
  }

  console.log("Finished:", totalDeleted);
}

main().catch(console.error);