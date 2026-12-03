# Challenge evidence

One file per challenge day of the Qodo "Build your software factory" hackathon. Each file has a
status line, real links (issues, PRs, commits, CI runs, Qodo finding IDs), trimmed real command
output, the steps that still need the author, and a draft Discussion reply. Statuses are not
rounded up: PARTIAL and INCOMPLETE say what is missing and why.

| Day               | Topic                              | Status                                                                                                   |
| ----------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [1](day-01.md)    | Your factory's first delivery      | DONE: screenshot added; post by the author                                                               |
| [2](day-02.md)    | Your factory, your rules           | DONE                                                                                                     |
| [3](day-03.md)    | Connect the factory to the backlog | DONE                                                                                                     |
| [4](day-04.md)    | Automate the first job             | PARTIAL: same agent run from the local CLI; Actions run needs the token secret and the Claude GitHub App |
| [5](day-05.md)    | Make the factory self-improve      | DONE: rule 5062817 active in Qodo; AGENTS.md rule 6 merged (#47)                                         |
| [6](day-06.md)    | Ask your codebase before you build | DONE: work order posted on #19                                                                           |
| [7](day-07.md)    | Close the feedback loop            | DONE: Review Resolver loop on PR #70, 0 open at head 9a344fb                                             |
| [8](day-08.md)    | Review before you commit           | DONE: local review on a code change (PR #70, 9a344fb)                                                    |
| [9](day-09.md)    | Set up quality gates               | DONE: severity mapping written                                                                           |
| [10](day-10.md)   | Factory with verification          | DONE: ticket #74 → PR #76 through every gate, local Qodo review before the first commit                  |
| [11](day-11.md)   | Make the reviewer yours            | DONE: same code re-reviewed (#49); 2 real bugs found, fixed in #52, #53                                  |
| [12](day-12.md)   | Give the factory the full picture  | DONE                                                                                                     |
| [13](day-13.md)   | Teach the factory a new skill      | DONE: fresh session `f44a347e…`                                                                          |
| [14](day-14.md)   | Quality gate as a workflow         | DONE: `src/tax/**` guard held #50; #51 labelled after fix                                                |
| [15](day-15.md)   | Show your factory                  | DONE: [published on X](https://x.com/_arpit1/status/2128349637774123420)                                 |
| [16](day-16.md)   | Scan the repo with Arnica          | DONE: scanned via org fork; SAST fixes merged in PR #44                                                  |
| [17](day-17.md)   | What did the agent decide?         | DONE: Agent Session Review of PR #14; the rounding-mode decision checked and accepted                    |
| [18](day-18.md)   | Turn a red build into feedback     | PARTIAL: `/checks` posted; Qodo says deprecated                                                          |
| [19](day-19.md)   | What is the factory learning?      | INCOMPLETE: not on the trial licence (waived by the organiser)                                           |
| [20](day-20.md)   | Monitor the factory's output       | DONE: deployed, scheduled run, alert sent                                                                |
| [Final](final.md) | Finalize the factory               | DONE: fresh setup; fresh tickets #29 (blocker) and #36 (PR #37)                                          |

[step-1-report.md](step-1-report.md) is the validator spike that started the project.
