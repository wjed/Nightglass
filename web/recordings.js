// Public demo runs. Verbatim extracts and local document receipts omitted.
export const recordings={
  "ask": {
    "question": "If the Fed authenticated the messages, does that prove Bangladesh Bank authorized the payments?",
    "points": [
      {
        "claim": "No. The New York Fed confirmed that SWIFT authenticated the payment instructions.",
        "ref": "F2",
        "place": "US",
        "source": "fed",
        "locator": "Statement · ¶2"
      },
      {
        "claim": "The joint statement described the activity on Bangladesh’s account as fraud.",
        "ref": "J2",
        "place": "BD",
        "source": "joint",
        "locator": "Statement · ¶2"
      }
    ],
    "gap": "Message authentication alone does not establish whether Bangladesh Bank authorized the payments.",
    "followUp": "",
    "kind": "ask",
    "include": false,
    "lead": "holds",
    "passages": [
      "F1",
      "F2",
      "J1",
      "J2",
      "I6",
      "C1",
      "C2"
    ],
    "provider": "OpenAI Codex CLI",
    "createdAt": "2026-12-27T20:11:20+00:00",
    "recorded": true
  },
  "brief": {
    "question": "",
    "points": [
      {
        "claim": "The FBI affidavit put Bangladesh Bank’s initial loss at approximately $81M.",
        "ref": "A144",
        "place": "BD",
        "source": "affidavit",
        "locator": "PDF p. 60 · ¶144"
      },
      {
        "claim": "The federal indictment alleged attempted transfers totaling approximately $951M.",
        "ref": "I6",
        "place": "BD",
        "source": "indictment",
        "locator": "PDF p. 17 · Act 6"
      },
      {
        "claim": "The indictment alleged that about $101M was sent across the two destinations.",
        "ref": "I6",
        "place": "none",
        "source": "indictment",
        "locator": "PDF p. 17 · Act 6"
      },
      {
        "claim": "In 2019, Bangladesh Bank and the New York Fed reported ongoing recovery efforts.",
        "ref": "J1",
        "place": "none",
        "source": "joint",
        "locator": "Statement · ¶1"
      },
      {
        "claim": "The civil complaint alleged that Philippine branch employees waited over six hours to place account holds.",
        "ref": "C2",
        "place": "PH",
        "source": "civil",
        "locator": "226 AD3d 66–67 · Stop requests 2"
      }
    ],
    "gap": "The final amount recovered remains unknown.",
    "followUp": "Compare the Philippine branch’s timestamped stop payment requests with its account hold records to verify the alleged interval.",
    "cliModel": "gpt-6.3-astra",
    "kind": "brief",
    "include": true,
    "lead": "holds",
    "passages": [
      "F1",
      "F2",
      "A144",
      "A145",
      "A146",
      "J1",
      "J2",
      "I6",
      "C1",
      "C2"
    ],
    "provider": "OpenAI Codex CLI",
    "createdAt": "2026-12-27T20:12:13+00:00",
    "recorded": true
  }
};
