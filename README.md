# Lumena engineering interview · QA design exercise

Clone this prototype, critique the user experience, and **implement a design improvement in the running app**. We’ll discuss your decisions and walk through the change together. The customer context below replaces a discovery interview. No healthcare background or outside research is required.

## Run locally

Use Node.js 22.20 or later in the 22.x line, or Node.js 24, with npm. If you use nvm, run `nvm install` in the repo to select the version in `.nvmrc`.

```sh
git clone https://github.com/Lumena-Systems/qa-design-interview.git
cd qa-design-interview
npm ci
npm run dev
```

Open [the local app](http://127.0.0.1:3001). If port 3001 is busy, use the URL Vite prints in your terminal. No login, backend, database, environment file, or API keys are needed.

## What to do

1. **Critique the experience.** Pick a concrete task and walk through it as a reviewer or QA lead. Show what works, where the user might struggle, and why it matters.
2. **Prioritize.** Choose one problem worth solving first. Explain your assumptions, alternatives, and what you’re leaving for later.
3. **Implement the change.** Edit the frontend in this repo. Aim for a focused interaction we can try in the browser. Use the included fictional data and add sample cases if helpful.
4. **Demo and verify.** Show the before and after, including an edge case. Explain how you tested the change and how you’d tell whether it improved the workflow.

Keep your changes local for the walkthrough. You don’t need to publish a fork, open a pull request, deploy the app, or prepare slides.

## A day on the QA team

A clinician finishes a visit and submits a note in the electronic health record (EHR). The agency needs to know whether the record is complete, whether it supports the care provided, and whether anything needs to be resolved before billing. That review is called quality assurance (QA).

At the agency in this exercise, every submitted note goes through review. The team also checks related documents across the patient’s chart. A note can look fine on its own and still conflict with a physician’s order or an earlier assessment.

1. **Set the review criteria.** The QA lead translates payer requirements, regulatory obligations, and agency policy into checklists. Different checks apply at admission, during ongoing care, and at discharge. Some issues can wait for follow-up. Others need to stop a claim from going out.
2. **Review the chart.** Operations reviewers check for missing forms, signatures, and deadlines. Clinical reviewers assess whether the documentation makes sense in context. For example, if a nurse describes a significant decline, the reviewer checks whether the plan of care reflects that change.
3. **Resolve findings.** A reviewer looks at the underlying evidence before acting on a flag. If the documentation is adequate, they can clear the finding and explain why. If it needs correction, they send a specific request to the responsible clinician. The clinician updates the record and returns it for review.
4. **Close the loop.** The reviewer verifies the correction. Billing needs to know whether a claim can proceed. The QA lead needs to see what’s outstanding, who owns it, and what happened if the agency is audited later.

The team spends time reading routine notes and chasing corrections. A missed issue can lead to a denied claim, repayment, or a finding during an inspection. An unnecessary flag also has a cost. It interrupts a clinician and can delay payment.

## An example to keep in mind

A hospice patient is admitted. The chart includes a certification of terminal illness (CTI) with a physician’s narrative, but the required signature is missing. A reviewer finds the document, confirms the omission, and asks the care team to obtain the signature. Once the signed version comes back, the reviewer verifies it and clears the hold if nothing else is outstanding.

Now imagine the document is signed, but the narrative is too vague to explain why the patient qualifies. The first issue is a straightforward presence check. The second requires judgment. Consider how the people involved would handle each case.

## Explore the prototype

Start on the QA Dashboard. The records are fictional and some actions are simulated. Changes are local to your browser session. Reload to reset the demo data.

| Area | What it’s for |
| --- | --- |
| **QA Dashboard** | See deadlines, financial exposure, and items that need attention. |
| **QA Center** | Find documents waiting for review and inspect individual cases. |
| **Checks** | Browse the rules the agency uses. Open a check to see its configuration and evaluation. |

Under **Configuration**, *Off* disables a check, *Advisory* flags a potential issue, and *Hold claim* pauses billing until the issue is addressed or an authorized exception is documented.

Under **Evaluation**, compare the check’s decisions with reviewer-approved answers (golden labels). Try “CTI signed + physician narrative (admission)” and inspect a disagreement in the matrix. Rule-based checks use simulated examples. The 12 AI checks, including “F2F content + clinical findings attestation sufficiency,” use saved demo runs. A **false pass** means the AI cleared something a reviewer said should fail. A **false flag** means the AI raised an issue the reviewer considered acceptable.

## Code guide

The app uses React, TypeScript, Vite, and Tailwind CSS. Run commands from the repository root.

| Where | What you’ll find |
| --- | --- |
| [App shell](frontend/src/pages/App/index.tsx) | Sidebar, header, and routes |
| [QA screens](frontend/src/pages/App/qa) | Dashboard, check catalog, evaluation, and review screens |
| [QA Center](frontend/src/pages/App/clinical/qa-center) | Document queue and filters |
| [UI components](ui/src/components/ui) | Shared controls and styling |
| [Demo data](frontend/src/mock) | Fictional records and in-memory actions used by [the query adapter](frontend/src/api.ts) |

The prototype simulates workflows. It doesn’t run live AI or submit claims. Some actions are illustrative and the review screen uses sample results. You can make reasonable assumptions about behavior outside your chosen flow.

Run `npm test` for unit tests, `npm run typecheck` for TypeScript checks, and `npm run build` to build the frontend.
