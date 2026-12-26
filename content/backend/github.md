### Q1. What is version control, and why use it?
Subtopic: Version Control Basics

The checkout page breaks on Tuesday. `git log -- src/checkout.js` shows that Ravi changed the tax rounding on Monday, the commit message explains why, and `git revert` undoes only that change while everyone else's work stays. With folders named `checkout_final_v2`, none of that is possible.

### Q2. What is Git?
Subtopic: Version Control Basics

On a train with no network, after an earlier `git clone`, these all still work because the history is on your disk:

```bash
git log --oneline -5
git diff HEAD~3 -- src/app.js
git switch -c fix/typo
git commit -am "Fix typo"
```

Only `git fetch`, `git pull` and `git push` need the connection.

### Q3. Git vs GitHub?
Subtopic: Version Control Basics

A team moves from GitHub to GitLab. The Git part is two commands, because every commit, branch and tag is plain Git data:

```bash
git remote set-url origin git@gitlab.com:acme/shop.git
git push -u origin --all && git push origin --tags
```

Pull requests, issues and Actions workflow runs do not come along, because they belong to GitHub, not to Git.

### Q4. Centralized vs distributed version control?
Subtopic: Version Control Basics

The server is down for an hour. With SVN, nobody can commit or browse old revisions. With Git, five developers keep committing locally and push when it returns. If its disk is lost, one of them can create an empty repository and push the branches and tags from a full, up-to-date clone.

### Q5. What are the main areas in Git?
Subtopic: Repository Areas

Following one edit to `app.js` through the areas, using `git status --short`:

```text
after editing      ->  " M app.js"   changed in the working directory
after git add      ->  "M  app.js"   in the staging area
after git commit   ->  (no output)   in the local repository
after git push     ->  the commit is also on the remote
```

The left column is the staging area and the right column is the working directory.

### Q6. Why does Git have a staging area?
Subtopic: Repository Areas

While fixing a login bug in `auth.js`, you also correct a typo in `README.md`. Staging lets you record them as two commits:

```bash
git add auth.js
git commit -m "fix: reject expired login tokens"
git add README.md
git commit -m "docs: fix typo in setup steps"
```

If the fix must be reverted later, the README change is not affected.

### Q7. What states can a file be in?
Subtopic: Repository Areas

A file can be staged and modified at once. Stage `app.js`, edit it again, and create `notes.txt`:

```text
$ git status --short
MM app.js
?? notes.txt
```

`MM` means one version is staged and there are newer unstaged edits; `??` means untracked. A commit now would contain only the staged version of `app.js`.

### Q8. What is a commit?
Subtopic: Commits and HEAD

The raw content of a commit shows the link to the snapshot (`tree`) and to the previous commit (`parent`):

```text
$ git cat-file -p HEAD
tree 1bf314e83570b9c7fc5658864e266db6c2f24df8
parent 83eefdd3a171b192e20abbaec2cd0a6c5e4ded1a
author Asha <asha@example.com> 1798271563 +0530
committer Asha <asha@example.com> 1798271563 +0530

Rename
```

Fixing even one letter of the message would give a different commit hash.

### Q9. What is HEAD?
Subtopic: Commits and HEAD

HEAD is a small file. On a branch it holds the branch name, not a hash:

```text
$ cat .git/HEAD
ref: refs/heads/main
```

When you commit, `main` moves to the new commit and HEAD still says `main`. After `git switch --detach v1.0`, the file holds a commit hash instead.

### Q10. What is the difference between `HEAD~` and `HEAD^`?
Subtopic: Commits and HEAD

`feature2` has just been merged into `main`, so HEAD is the merge commit:

```text
*   86e7928 Merge feature2      HEAD
|\
| * e9e0664 Add g2              HEAD^2
| * 6757072 Add g               HEAD^2~1
* | eaba2c5 Main work           HEAD^1, same as HEAD~1
|/
* 9c729cf Add f                 HEAD~2
```

### Q11. What does the `.git` folder contain?
Subtopic: Repository Areas

A branch is just a small file in `refs/`:

```text
$ cat .git/refs/heads/feature
9c729cf82ed28a1d509c16df1bfde44937b85f4e
```

If you delete `.git` by mistake, your source files stay but commits, stashes and unpushed branches are gone. Cloning again brings back only what was pushed. (Git may also move refs into one `packed-refs` file.)

### Q12. How do you configure Git for the first time?
Subtopic: Setup and Configuration

Your personal email is set globally, but one work repository needs another address:

```text
$ git config --local user.email asha@work.example.com
$ git config --show-origin --get-all user.email
file:/home/asha/.gitconfig    asha@example.com
file:.git/config              asha@work.example.com
```

The last value wins, so commits in this repository use the work address.

### Q13. `git init` vs `git clone`?
Subtopic: Setup and Configuration

Putting an existing local folder on GitHub starts with `init`, so you must add the remote yourself; a clone would already have it.

```bash
cd my-app
git init
git add . && git commit -m "Initial commit"
git remote add origin git@github.com:asha/my-app.git
git push -u origin main
```

This assumes the default branch is `main` and the GitHub repository was created empty.

### Q14. Describe the basic daily workflow.
Subtopic: Staging and Committing

The next day a reviewer asks for a change. You do not open a new pull request; you add a commit to the same branch, and the open pull request updates itself:

```bash
git switch feature/login
git add -p
git commit -m "Validate email before login"
git push
```

Plain `git push` is enough now, because `-u` set the upstream the first time.

### Q15. `git add .` vs `git add -A` vs `git add -u`?
Subtopic: Staging and Committing

You are in `sub/`. In the parent folder, `f` was edited and `n` is new; in `sub/`, `s` is new.

| Command | Stages |
|---|---|
| `git add .` | `sub/s` only |
| `git add -A` | `f`, `n` and `sub/s` |
| `git add -u` | `f` only |

From the repository root, `git add .` and `git add -A` would do the same thing.

### Q16. What does `git commit -am` do?
Subtopic: Staging and Committing

You edited `app.js` and created `notes.txt`:

```text
$ git commit -am "Update port"
[main 83eefdd] Update port
 1 file changed, 2 insertions(+)
$ git status --short
?? notes.txt
```

The new file was left out. This is a common reason for "works on my machine": the commit imports a file that was never added.

### Q17. What makes a good commit message?
Subtopic: Staging and Committing

### Q18. How do you view differences?
Subtopic: Inspecting History

You ran `git add app.js` and nothing else has changed since. `git diff` prints nothing, which looks as if your work has vanished. It has not: `git diff` compares with the staging area, which now matches.

```text
$ git diff --stat
$ git diff --staged --stat
 app.js | 1 +
 1 file changed, 1 insertion(+)
```

### Q19. How do you explore history?
Subtopic: Inspecting History

Someone deleted the function `calculateTax` and you need to know when. Because `-S` finds commits that changed how often a text occurs, the newest result is the removal and the oldest is the introduction:

```text
$ git log --oneline -S "calculateTax"
c41d9aa Move tax logic to the billing service
7be20f3 Add tax calculation to checkout
```

`git show c41d9aa` then displays the full change.

### Q20. How do you find who changed a line?
Subtopic: Inspecting History

A commit that only re-indented the file hides the real author of the line. `-w` looks past it:

```text
$ git blame -L 1,1 p
8b7aee50 (Asha 2026-12-26 13:22:59 +0530 1)   a
$ git blame -w -L 1,1 p
0e4b16ad (Asha 2026-12-26 13:22:59 +0530 1)   a
```

Then run `git show 0e4b16ad` to read why the line was written.

### Q21. What is `.gitignore`?
Subtopic: Ignoring and Removing Files

### Q22. Why is my file still tracked after adding it to `.gitignore`?
Subtopic: Ignoring and Removing Files

### Q23. `git rm` vs `rm`?
Subtopic: Ignoring and Removing Files

The position of `D` in the short status shows the difference:

```text
$ rm src/a.js
$ git status --short
 D src/a.js        deleted on disk, not staged

$ git rm src/a.js
$ git status --short
D  src/a.js        deletion staged, ready to commit
```

`git restore src/a.js` brings the file back in the first case. In the second, use `git restore --staged --worktree src/a.js`.

### Q24. Does Git track empty folders?
Subtopic: Ignoring and Removing Files

An app writes to `logs/` and fails if the folder is missing. To keep the folder but not the log files, put this in `logs/.gitignore`:

```text
*
!.gitignore
```

The `.gitignore` file itself is tracked, so the folder exists after every clone, and everything else in it is ignored. This replaces a separate `.gitkeep`.

### Q25. What is a branch?
Subtopic: Branch Basics

Creating a branch writes one small file, whatever the size of the repository. Here both names point to the same commit until you commit again:

```text
$ git branch feature
$ git log --oneline -1 --decorate
9c729cf (HEAD -> main, feature) Add f
```

If you switch to `feature` and commit, only `feature` moves; `main` stays at `9c729cf`.

### Q26. Show the common branch commands.
Subtopic: Branch Basics

A teammate pushed `feature/search` and you want to work on it. You do not need `-c`:

```bash
git fetch
git switch feature/search
```

There is no local branch with that name, but `origin/feature/search` exists, so Git creates a local branch that tracks it.

### Q27. `git checkout` vs `git switch` vs `git restore`?
Subtopic: Branch Basics

The same old command could do two very different things, one of which destroys work:

```bash
git checkout main        # switches branch
git checkout -- app.js   # throws away unstaged edits to app.js

git switch main          # only ever switches
git restore app.js       # only ever restores files
```

`git switch app.js` fails with `fatal: invalid reference: app.js`, so a mistyped branch name cannot overwrite a file.

### Q28. What is a merge? Fast-forward vs three-way?
Subtopic: Merge Types

In a fast-forward, `main` had no commits of its own:

```text
$ git merge feature
Updating 0f45ef6..9c729cf
Fast-forward
```

After both branches have new commits, `git merge --ff-only feature2` stops with `fatal: Not possible to fast-forward, aborting.`, while a normal merge reports:

```text
Merge made by the 'ort' strategy.
```

### Q29. What is a merge conflict, and how do you resolve it?
Subtopic: Merge Conflicts

### Q30. What do "ours" and "theirs" mean?
Subtopic: Merge Conflicts

### Q31. How do you reduce merge conflicts?
Subtopic: Merge Conflicts

You rebase a long branch, abort it, and try again the next day. With `rerere` on, Git remembers how you resolved `config.yml` and reports the second time:

```text
CONFLICT (content): Merge conflict in config.yml
Resolved 'config.yml' using previous resolution.
```

You still check the result and run `git add config.yml`, but you do not edit the conflict by hand again.

### Q32. What is a detached HEAD?
Subtopic: Branch Basics

You check out an old commit, make a fix there, then switch away. Git warns you:

```text
$ git switch main
Warning: you are leaving 1 commit behind, not connected to
any of your branches:

  f140790 Detached work
```

The commit is not lost yet. Give it a name with `git branch rescue f140790`.

### Q33. What is a squash merge?
Subtopic: Merge Types

Branch `sq` was squash-merged, so its original commit is not part of `main`:

```text
$ git branch -d sq
error: the branch 'sq' is not fully merged
hint: If you are sure you want to delete it, run 'git branch -D sq'
```

After confirming that the pull request was merged, `git branch -D sq` is the right choice.

### Q34. How do you see which branches are merged?
Subtopic: Branch Basics

Before a clean-up, list what is safe to delete and what still needs a look:

```text
$ git branch --merged main
  feature/login
* main
$ git branch --no-merged main
  feature/export
```

`git branch -d feature/login` succeeds. Check `feature/export` first: it is either unfinished or was squash-merged.

### Q35. What is a rebase?
Subtopic: Rebase Basics

### Q36. Merge vs rebase?
Subtopic: Rebase Basics

`main` gained commit C while `feature` had D and E:

```text
Before          Merge main into feature    Rebase feature on main

A--B--C  main   A--B--C--.                 A--B--C--D'--E'
    \               \     \
     D--E            D--E--M
```

M has two parents and D and E keep their hashes. D' and E' contain the same changes as D and E but are new commits.

### Q37. What is the golden rule of rebasing?
Subtopic: Rebase Basics

Ravi starts a branch from your pushed commit `D`. You then rebase and force push, so `D` becomes `D'`. When Ravi merges your branch, his history contains both `D` and `D'`: the same change twice, often with conflicts against himself. Had you merged `main` instead of rebasing, `D` would still exist and he would have nothing to repair.

### Q38. What is interactive rebase?
Subtopic: Cleaning Up Commits

Before opening a pull request, you turn four messy commits into two. The editor lists the oldest first, and you change the first words:

```text
pick   a1f3c20 Add login form
fixup  b77d914 fix typo
pick   c09e5ab Add password reset
fixup  d5512fe forgot test file
```

The result is `Add login form` and `Add password reset`. If it goes wrong midway, `git rebase --abort` restores the branch as it was.

### Q39. How do you squash the last three commits?
Subtopic: Cleaning Up Commits

To squash the whole branch without counting commits, reset to the point where it left `main`:

```bash
git reset --soft "$(git merge-base main HEAD)"
git commit -m "Add login feature"
```

Every change from the branch is still staged after the reset, so one commit captures all of it. Start with a clean working directory.

### Q40. How do you change the last commit?
Subtopic: Cleaning Up Commits

Amending creates a new commit, so the hash changes:

```text
$ git log --oneline -1
bf08d91 Add validation
$ git commit --amend -m "Validate login form"
$ git log --oneline -1
b6ec329 Validate login form
```

If `bf08d91` was already pushed to your own feature branch, a normal push is now rejected; use `git push --force-with-lease`.

### Q41. What are `--fixup` and `--autosquash`?
Subtopic: Cleaning Up Commits

A reviewer finds a mistake in `7dc1797`, the commit before your latest one. You stage the correction and run `git commit --fixup 7dc1797`. With `--autosquash`, the rebase list is already in the right order:

```text
pick  7dc1797 Add login form
fixup dddb5e6 fixup! Add login form
pick  6c3af44 Add validation
```

Save and close the editor, and the correction becomes part of `Add login form`.

### Q42. What does `git rebase --onto` do?
Subtopic: Moving Commits

### Q43. What is cherry-pick?
Subtopic: Moving Commits

### Q44. `git reset` vs `git revert`?
Subtopic: Reset and Revert

The history is A, B, C and you want to undo C.

```text
git reset --hard HEAD~1   ->  A--B           C is gone from the branch
git revert HEAD           ->  A--B--C--C'    C' applies the opposite change
```

If C is already on shared `main`, choose the revert: teammates simply pull `C'`. After a reset, their copies would still contain C and could push it back.

### Q45. `--soft` vs `--mixed` vs `--hard` reset?
Subtopic: Reset and Revert

The last commit changed one line in `app.js`. This is `git status --short` after each kind of `git reset HEAD~1`:

```text
--soft    "M  app.js"    still staged, ready to commit again
--mixed   " M app.js"    edit kept, but unstaged
--hard    (no output)    edit removed from disk
```

After `--hard`, the committed change can still be found through `git reflog`; edits that were never committed cannot.

### Q46. How do you undo common mistakes?
Subtopic: Reset and Revert

You staged a change to `app.js` and then edited it further. `git restore app.js` removes only the later edits, because it copies the file from the staging area. To go all the way back to the last commit:

```bash
git restore --staged --worktree app.js
```

This permanently discards the edits, so check `git diff HEAD -- app.js` first.

### Q47. What is the reflog?
Subtopic: Recovering Work

### Q48. Can you recover work that was never committed?
Subtopic: Recovering Work

You ran `git add lost.txt`, then `git reset --hard`. The staged content is still in the object database:

```text
$ git fsck --lost-found
dangling blob 19d9cc8584ac2c7dcf57d2680375e80f099dc481
$ git show 19d9cc85 > lost.txt
```

The blob has no file name, so with several results you open each one to find yours.

### Q49. How do you revert a merge commit?
Subtopic: Reset and Revert

```text
$ git revert HEAD
error: commit 86e7928... is a merge but no -m option was given.
$ git revert -m 1 HEAD --no-edit
[main 8668dff] Revert "Merge feature2"
$ git merge feature2
Already up to date.
```

The last line is the catch: `feature2` cannot be merged again. Once the bug is fixed, run `git revert 8668dff` to bring the original changes back, then merge the fix.

### Q50. What is `git stash`?
Subtopic: Stash and Clean

### Q51. What does `git clean` do?
Subtopic: Stash and Clean

### Q52. What are `origin` and `upstream`?
Subtopic: Remote Setup

You forked `acme/shop` as `asha/shop` and cloned your fork:

```text
$ git remote -v
origin    git@github.com:asha/shop.git (fetch)
origin    git@github.com:asha/shop.git (push)
upstream  https://github.com/acme/shop.git (fetch)
upstream  https://github.com/acme/shop.git (push)
```

You fetch new work from `upstream` and push your branches to `origin`. `upstream` appears only after you add it.

### Q53. `git fetch` vs `git pull`?
Subtopic: Fetch and Pull

Look before you merge: fetch, then list what is new on the remote.

```bash
git fetch
git log --oneline main..origin/main   # commits you do not have yet
git diff main...origin/main           # what they change
git merge origin/main                 # bring them in when ready
```

With `git pull`, the last step happens immediately, without the chance to look.

### Q54. `git pull` vs `git pull --rebase`?
Subtopic: Fetch and Pull

### Q55. What is a tracking branch?
Subtopic: Pushing and Tracking

```text
$ git branch -vv
* feature/login 6c3af44 [origin/feature/login: ahead 2] Add validation
  main          81682e8 [origin/main: behind 3] three
  spike         f29a4f6 one
```

`feature/login` has 2 commits to push, `main` is 3 behind and needs a pull, and `spike` tracks nothing, so a plain `git push` from it fails until you set an upstream.

### Q56. Why was my push rejected (non-fast-forward)?
Subtopic: Pushing and Tracking

Ravi pushed to `main` after your last pull:

```text
$ git push
 ! [rejected]        main -> main (fetch first)
$ git pull --rebase
Successfully rebased and updated refs/heads/main.
$ git push
   535fbad..81682e8  main -> main
```

`(fetch first)` means you have not downloaded the new commits yet. After a fetch, the same problem is shown as `(non-fast-forward)`.

### Q57. `--force` vs `--force-with-lease`?
Subtopic: Pushing and Tracking

You rebased your branch, but Ravi pushed a commit to it that you never fetched:

```text
$ git push --force-with-lease
 ! [rejected]        main -> main (stale info)
error: failed to push some refs
```

`--force` would have silently deleted his commit. Now you fetch, include his work, and push again.

### Q58. How do you manage remotes?
Subtopic: Remote Setup

You cloned over HTTPS and want to switch to SSH without cloning again:

```text
$ git remote set-url origin git@github.com:asha/shop.git
$ git remote -v
origin  git@github.com:asha/shop.git (fetch)
origin  git@github.com:asha/shop.git (push)
```

Your branches and commits are unchanged; only the address in `.git/config` is different.

### Q59. HTTPS vs SSH?
Subtopic: Remote Setup

### Q60. How do you keep a fork up to date?
Subtopic: Fetch and Pull

`--ff-only` protects you if you committed to your fork's `main` by mistake: it stops with `fatal: Not possible to fast-forward, aborting.` Move the commits to a branch, then sync:

```bash
git branch my-change                # keep your commits here
git reset --hard upstream/main      # discards uncommitted edits
git push --force-with-lease origin main
```

Keeping `main` free of your own commits avoids this.

### Q61. What object types does Git store?
Subtopic: Objects and Plumbing

Starting at a commit, you can follow the objects by hand:

```text
$ git cat-file -t HEAD
commit
$ git cat-file -p 'HEAD^{tree}'
100644 blob 4ae814027c3e57de12a8e71c84f81a6162c1aad4    app.js
040000 tree 2a287beb5409b802c120d00921a14f3aeeb973af    src
```

The name `app.js` is stored in the tree, not in the blob, so two identical files with different names share one blob.

### Q62. Does Git store snapshots or differences?
Subtopic: Storage and Integrity

A project has 500 files and you change only `src/api/user.js`. The new commit adds 5 objects:

```text
1 blob     new content of user.js
3 trees    src/api, src and the root folder
1 commit
```

The other 499 files are not copied. The new trees point to the blobs that already exist.

### Q63. How does Git ensure integrity?
Subtopic: Storage and Integrity

One extra character gives a completely different name:

```text
$ echo hello | git hash-object --stdin
ce013625030ba8dba906f756967f9e9ca394464a
$ echo "hello!" | git hash-object --stdin
4effa19f4f75f846c3229b9dbdbad14eff362f32
```

If someone altered a file in an old commit, its blob, trees and commit would get new hashes, and so would every commit after it. Your clone would no longer match, so the change could not go unnoticed.

### Q64. What are refs?
Subtopic: Refs and Repository Layout

```text
$ git show-ref
81682e89b2069c5e9f90596cdf2647782add1ad3 refs/heads/main
81682e89b2069c5e9f90596cdf2647782add1ad3 refs/remotes/origin/HEAD
81682e89b2069c5e9f90596cdf2647782add1ad3 refs/remotes/origin/main
```

All three names point to the same commit, so `main` was in sync at the last fetch. The full name helps when a tag and a branch are both called `release`: use `refs/tags/release` or `refs/heads/release`.

### Q65. What does `git gc` do?
Subtopic: Storage and Integrity

In a small repository, 24 separate object files become packed ones:

```text
$ git count-objects -v      $ git gc      $ git count-objects -v
count: 24                                 count: 0
in-pack: 0                                in-pack: 24
```

This is also why a commit lost in a bad reset can be recovered today but perhaps not next year: once its reflog entry expires, `gc` may delete it.

### Q66. What is a bare repository?
Subtopic: Refs and Repository Layout

You can try pushing and pulling without GitHub by using a bare repository on your own disk:

```bash
git init --bare ~/demo.git
git clone ~/demo.git ~/work-a
git clone ~/demo.git ~/work-b
```

Push from `work-a` and pull in `work-b`. `demo.git` holds `HEAD`, `objects/` and `refs/` directly, with no source files to edit.

### Q67. Plumbing vs porcelain commands?
Subtopic: Objects and Plumbing

A deploy script needs values, not text meant for people:

```bash
sha=$(git rev-parse --short HEAD)
if [ -n "$(git status --porcelain)" ]; then
  echo "Uncommitted changes, stopping" >&2
  exit 1
fi
docker build -t "shop:$sha" .
```

Despite its name, the `--porcelain` option gives a stable format intended for scripts.

### Q68. What is `git bisect`?
Subtopic: Finding and Marking Commits

### Q69. What are Git hooks?
Subtopic: Hooks and Configuration

A `.git/hooks/pre-commit` file (made executable) that blocks leftover debug code:

```bash
#!/bin/sh
if git diff --cached | grep -q 'console\.log'; then
  echo "Remove console.log before committing"
  exit 1
fi
```

Any non-zero exit code cancels the commit. `git commit --no-verify` skips the hook, so a lint job in CI should check the same rule.

### Q70. Lightweight vs annotated tag?
Subtopic: Finding and Marking Commits

### Q71. What are submodules? What is the alternative?
Subtopic: Submodules and Worktrees

The first character of `git submodule status` shows whether a submodule is in order:

```text
 81682e8... libs/shared    matches the recorded commit
-81682e8... libs/shared    not initialized (empty folder)
+535fbad... libs/shared    a different commit is checked out
```

A new teammate whose build fails because `libs/shared` is empty is in the second case and needs `git submodule update --init`.

### Q72. What is a worktree?
Subtopic: Submodules and Worktrees

### Q73. What is Git LFS?
Subtopic: Large Repositories

After `git lfs track "*.psd"`, a 126 MB design file is stored in Git as a pointer of about 130 bytes:

```text
version https://git-lfs.github.com/spec/v1
oid sha256:4d7a214614ab2935c943f9e0ff69d22eadbb8f32b1258daaa5e2ca24d17e2393
size 132735504
```

If a build shows this text instead of an image, the real content was never fetched. Run `git lfs pull`.

### Q74. How do you handle a very large repository?
Subtopic: Large Repositories

In GitHub Actions, `actions/checkout` makes a shallow clone with one commit by default. A step that runs `git describe --tags` or compares with `main` then fails, so ask for the full history in that job only:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
```

### Q75. What is `.gitattributes` for?
Subtopic: Hooks and Configuration

```text
* text=auto
*.sh   text eol=lf
*.bat  text eol=crlf
*.png  binary
*.psd  filter=lfs diff=lfs merge=lfs -text
```

The `*.sh` line fixes a common failure: a script checked out on Windows with CRLF endings and copied into a Linux container stops with `/bin/sh^M: bad interpreter`.

### Q76. How do you create useful aliases?
Subtopic: Hooks and Configuration

An alias can also undo things, or run a shell command when it starts with `!`:

```bash
git config --global alias.undo "reset --soft HEAD~1"
git config --global alias.root '!pwd'
```

`git undo` removes the last commit but keeps its changes staged. `git root` prints the top folder of the repository, because shell aliases run from there.

### Q77. What is a pull request?
Subtopic: Pull Request Basics

Asha pushes `feature/export` and opens pull request #57 into `main`. CI reports one failing test, and Ravi comments on line 40. She pushes two more commits, which appear in #57 automatically. The check turns green, Ravi approves and the branch is merged. Git itself only saw a branch, some commits and a merge.

### Q78. Fork vs clone vs branch?
Subtopic: Forks and Contributions

- Fixing a bug in an open-source library you cannot push to: **fork** it to `asha/library`, then **clone** the fork.
- Working on your employer's `acme/shop`, where you have write access: **clone** it directly and create a **branch**. No fork is needed.

In both cases the change ends as a pull request; from a fork it goes from `asha:fix-date` to `library:main`.

### Q79. How do you contribute to an open-source project?
Subtopic: Forks and Contributions

Fixing issue #310 with the GitHub CLI, from fork to pull request:

```bash
gh repo fork acme/library --clone    # also adds the upstream remote
cd library
git switch -c fix/310-date-parsing
# edit the code and add a test
git commit -am "Fix date parsing for leap years"
git push -u origin fix/310-date-parsing
gh pr create --fill
```

Comment on the issue first, so that nobody does the same work twice.

### Q80. What are the three merge options on a pull request?
Subtopic: Merging and Protection

A pull request has the commits `Add export`, `fix typo` and `fix tests`. On `main` you get:

```text
Merge commit      Add export, fix typo, fix tests, Merge pull request #57
Squash and merge  Add CSV export (#57)
Rebase and merge  Add export, fix typo, fix tests   (new hashes)
```

With messy commits like these, squash keeps `main` readable, and one `git revert` undoes the whole feature.

### Q81. What makes a good pull request?
Subtopic: Code Review

```text
Title: Prevent duplicate orders on double click

Why:   Two quick clicks on "Pay" created two orders. Fixes #214.
What:  Disable the button while saving; add a unique index on request_id.
Test:  npm test. Manually: double-click Pay, only one order appears.
Risk:  The migration adds an index to orders (2 million rows). Run it first.
```

A reviewer knows what to check before opening a file. Compare that with a title such as "updates".

### Q82. How do you review code well?
Subtopic: Code Review

A weak comment is "this is wrong". A useful one says how serious it is, why, and what could be done:

```text
blocking: two requests can both pass the stock check on line 42 before
either one saves, so we could sell the last item twice. Could we update
with "WHERE stock > 0" and check the affected row count?

nit (optional): `d` could be `deliveryDate`.
```

### Q83. What is a draft pull request?
Subtopic: Pull Request Basics

You want feedback on a database design before writing the rest of the feature:

```bash
gh pr create --draft --title "Orders: new schema" --body "Please check the tables only"
gh pr ready     # later, when it is finished
```

While it is a draft, code owners are not asked for a review automatically. Marking it ready sends those requests.

### Q84. What are branch protection rules and rulesets?
Subtopic: Merging and Protection

With "require a pull request" on `main`, a direct push fails even though your local commit is fine:

```text
$ git push origin main
remote: error: GH006: Protected branch update failed for refs/heads/main.
 ! [remote rejected] main -> main (protected branch hook declined)
```

Move the commit to a branch with `git switch -c fix/header`, push that, and open a pull request.

### Q85. What is CODEOWNERS?
Subtopic: Code Review

### Q86. How do issues link to pull requests?
Subtopic: Pull Request Basics

```text
Closes #42 and closes #43
Closes acme/docs#7
Related to #50
```

Merging into `main` closes #42, #43 and, if you have permission there, issue 7 in the other repository. #50 is only linked. Repeat the keyword for each issue: `Closes #42, #43` closes only #42. If the pull request targets `develop` and `main` is the default branch, nothing closes.

### Q87. What is a merge queue?
Subtopic: Merging and Protection

Pull request A renames `getUser()` to `findUser()`. Pull request B adds a new call to `getUser()`. Each passes alone and there is no text conflict, but together they break `main`. In the queue, B is tested on top of A, fails and is removed. CI must run for the queue as well:

```yaml
on:
  pull_request:
  merge_group:
```

### Q88. What are the special files in a repository?
Subtopic: Platform Features

A small `.github/pull_request_template.md` fills in the description of every new pull request:

```text
What and why:

Linked issue: Closes #

- [ ] Tests added or updated
- [ ] No secrets or personal data in the diff
- [ ] Migration or rollout notes included
```

It must be on the default branch before it takes effect.

### Q89. What other GitHub features should you know?
Subtopic: Platform Features

Publishing version 1.4.0 of a command-line tool uses several of these. A **release** holds the downloads, and its notes are built from merged pull requests:

```bash
gh release create v1.4.0 ./dist/tool-linux.tar.gz --generate-notes
```

The container image goes to **Packages** as `ghcr.io/acme/tool:1.4.0`, the manual is hosted on **Pages**, and users ask questions in **Discussions**.

### Q90. What is the GitHub CLI?
Subtopic: Platform Features

The `--json` and `--jq` options make `gh` useful in scripts. To list the pull requests waiting for your review:

```bash
gh pr list --search "review-requested:@me" \
  --json number,title --jq '.[] | "#\(.number) \(.title)"'
```

```text
#57 Add CSV export
#61 Upgrade the payment client
```

### Q91. How do you use the GitHub API?
Subtopic: Platform Features

Checking that a webhook really came from GitHub, using the raw request body:

```js
import { createHmac, timingSafeEqual } from 'node:crypto'

function isFromGitHub(rawBody, header, secret) {
  const hash = createHmac('sha256', secret).update(rawBody).digest('hex')
  const expected = Buffer.from('sha256=' + hash)
  const received = Buffer.from(header ?? '')
  return received.length === expected.length && timingSafeEqual(received, expected)
}
```

Parsing the JSON first and serializing it again can change the bytes, and then a genuine request fails the check.

### Q92. What is Git Flow?
Subtopic: Branching Models

Releasing version 2.3.0 of a desktop app:

```text
develop          features for 2.3 are merged here
release/2.3.0    cut from develop; only bug fixes from now on
main             release merged here and tagged v2.3.0
develop          release merged back, so the fixes are not lost
```

Work on 2.4 continues on `develop` during testing. A crash in 2.3.0 is fixed on `hotfix/2.3.1`, cut from `main` and merged into both `main` and `develop`.

### Q93. What is GitHub Flow?
Subtopic: Branching Models

At 10:00 you branch `fix/invoice-total` from `main`. By 11:00 the pull request is open and checks pass, at 11:30 it is approved and merged, and by 11:40 the pipeline has deployed `main`. There is no release branch to update. To undo the change, you revert that one pull request and `main` deploys again.

### Q94. What is trunk-based development?
Subtopic: Branching Models

A new checkout takes three weeks, but its code is merged every day behind a flag:

```js
function renderCheckout(user, flags) {
  if (flags.isEnabled('new-checkout', user.id)) {
    return renderNewCheckout(user)
  }
  return renderOldCheckout(user)
}
```

It is deployed but switched off. You turn it on for staff, then 5% of users, then everyone, and finally delete the flag and the old code.

### Q95. How do you choose a strategy?
Subtopic: Choosing a Strategy

- Four developers, one web API, deployed several times a day with good tests: GitHub Flow. Only one version is ever live.
- An on-premises product where customers still run 4.1 and 4.2: keep `release/4.1` and `release/4.2`, because a security fix must be delivered to both without including unreleased 5.0 features.

### Q96. What is semantic versioning?
Subtopic: Versioning and Hotfixes

Starting from `1.4.2`:

```text
fix a rounding bug                      ->  1.4.3
add an optional "currency" parameter    ->  1.5.0
remove the old "price" field            ->  2.0.0
```

The lower numbers reset to 0 each time. In `package.json`, `"^1.4.2"` accepts 1.4.3 and 1.5.0 but not 2.0.0, so a breaking change released as 1.5.0 would reach users unexpectedly.

### Q97. How do you handle a production hotfix?
Subtopic: Versioning and Hotfixes

Production runs `v2.3.0`, while `main` already has unfinished work for 2.4:

```bash
git switch -c hotfix/2.3.1 v2.3.0
# fix the bug and add a test
git commit -am "Fix crash on empty cart"
git tag -a v2.3.1 -m "Fix crash on empty cart"
git push origin hotfix/2.3.1 v2.3.1

git switch -c port/empty-cart main
git cherry-pick -x v2.3.1    # then open a pull request to main
```

### Q98. Monorepo vs multiple repositories?
Subtopic: Choosing a Strategy

Renaming the API field `user_name` to `username` affects the backend, the web app and a shared types package. In a monorepo it is one pull request, tested together. With three repositories you release the types package, let the backend support both names, update the web app, and then remove the old name: four coordinated steps, but each team releases on its own schedule.

### Q99. What is GitHub Actions?
Subtopic: Workflow Basics

```yaml
name: Build and deploy            # workflow
on: push                          # event
jobs:
  build:                          # job 1
    runs-on: ubuntu-latest        # runner
    steps:
      - uses: actions/checkout@v4 # step using an action
      - run: make build           # step running a command
  deploy:                         # job 2, on another runner
    needs: build
    runs-on: ubuntu-latest
    steps:
      - run: echo "deploying"
```

If `build` fails, `deploy` is skipped. Without `needs`, both would start at once.

### Q100. Write a basic CI workflow.
Subtopic: Workflow Basics

The matrix produces two separate checks on the pull request, `test (20)` and `test (22)`. This matters when you upgrade: if branch protection requires `test (20)` and you change the matrix to `[22, 24]`, that check never reports and pull requests stay blocked with "Expected — Waiting for status to be reported". Update the required checks in the same change.

### Q101. What triggers can start a workflow?
Subtopic: Workflow Basics

```yaml
on:
  push:
    branches: [main]
    paths: ['services/api/**']
  schedule:
    - cron: '30 2 * * 1-5'
  workflow_dispatch:
    inputs:
      environment:
        type: choice
        options: [staging, production]
```

This runs when API files change on `main`, at 02:30 UTC (08:00 in India) on weekdays, and from a "Run workflow" button that asks for the environment.

### Q102. How do jobs share data?
Subtopic: Caches and Artifacts

Passing a version number from one job to another:

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    outputs:
      version: ${{ steps.v.outputs.version }}
    steps:
      - id: v
        run: echo "version=1.4.0" >> "$GITHUB_OUTPUT"
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploying ${{ needs.build.outputs.version }}"
```

For the built files themselves, use `actions/upload-artifact` in `build` and `actions/download-artifact` in `deploy`.

### Q103. Cache vs artifact?
Subtopic: Caches and Artifacts

```yaml
- uses: actions/cache@v4
  with:
    path: ~/.npm
    key: npm-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
    restore-keys: npm-${{ runner.os }}-
- run: npm ci
- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: test-report
    path: reports/
```

If the cache is missing, `npm ci` just takes longer. The report is an artifact because someone will want to open it, especially when the tests failed.

### Q104. How do you manage secrets?
Subtopic: Secrets and Deployment

Pass the secret as an environment variable to the one step that needs it:

```yaml
- run: ./deploy.sh
  env:
    API_KEY: ${{ secrets.DEPLOY_API_KEY }}
    REGION: ${{ vars.REGION }}
```

Masking looks for the exact value. If a script prints the key base64-encoded or reversed, it appears in the log unmasked.

### Q105. What is `GITHUB_TOKEN`?
Subtopic: Secrets and Deployment

A job that comments on pull requests needs one write permission:

```yaml
permissions:
  contents: read
  pull-requests: write
```

Every permission not listed becomes `none`. A common surprise: a workflow uses `GITHUB_TOKEN` to push a version bump, and CI does not run on that commit. If it must run, push with a GitHub App token instead.

### Q106. How do you deploy to a cloud without stored keys?
Subtopic: Secrets and Deployment

```yaml
permissions:
  id-token: write
  contents: read
steps:
  - uses: aws-actions/configure-aws-credentials@v4
    with:
      role-to-assume: arn:aws:iam::123456789012:role/deploy-shop
      aws-region: ap-south-1
  - run: aws s3 sync dist/ s3://shop-web-example
```

No AWS key is stored in GitHub. In the role's trust policy, limit the token's `sub` claim to this repository and its `production` environment; otherwise other repositories might be able to assume the role.

### Q107. What are environments?
Subtopic: Secrets and Deployment

```yaml
deploy:
  runs-on: ubuntu-latest
  environment:
    name: production
    url: https://shop.example.com
  steps:
    - run: ./deploy.sh
      env:
        DB_URL: ${{ secrets.DB_URL }}
```

With a required reviewer, the job waits until that person approves, and only then can it read the production `DB_URL`. A job using `staging` gets a different value under the same name.

### Q108. Reusable workflow vs composite action?
Subtopic: Reuse and Runners

The difference is visible in where `uses` appears:

```yaml
jobs:
  test:                                  # reusable workflow: a whole job
    uses: acme/ci/.github/workflows/node-test.yml@v1
    with:
      node-version: 22
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ./.github/actions/setup    # composite action: some steps
      - run: npm run build
```

Use the first to give 20 repositories the same test pipeline, and the second to avoid repeating three setup steps.

### Q109. GitHub-hosted vs self-hosted runners?
Subtopic: Reuse and Runners

Integration tests must reach a database at `10.0.5.20`, which has no public address. A runner on a VM inside that network can reach it, and jobs select it by label:

```yaml
jobs:
  integration:
    runs-on: [self-hosted, linux, internal-db]
  lint:
    runs-on: ubuntu-latest
```

Lint stays on a hosted runner because it needs nothing private.

### Q110. How do you speed up a slow pipeline?
Subtopic: Pipeline Speed and Debugging

A 12-minute test suite with 1 minute of setup takes 13 minutes. Split evenly over four jobs, each takes 1 + 3 = 4 minutes:

```yaml
strategy:
  matrix:
    shard: [1, 2, 3, 4]
steps:
  - run: npx playwright test --shard=${{ matrix.shard }}/4
```

You wait 4 minutes instead of 13, but use 4 × 4 = 16 runner minutes instead of 13.

### Q111. A workflow passes locally but fails in CI. How do you debug it?
Subtopic: Pipeline Speed and Debugging

CI reports `Cannot find module './UserService'`, but it works on your Mac. The file is `userService.js`: macOS and Windows normally ignore case, Linux does not. Rename it with Git so that the change is recorded:

```bash
git mv userService.js UserService.js
```

If a date test fails instead, try `TZ=UTC npm test` locally, since hosted runners use UTC.

### Q112. You pushed a secret to GitHub. What do you do?
Subtopic: Leaked Secrets

At 14:00 you notice that `config.js`, pushed at 13:30, contains a payment API key. First you create a new key in the provider's dashboard, deploy it and disable the old one. Next you check the provider's logs from 13:30 for calls you do not recognize. Only then do you move the key to a secret manager and consider cleaning the history. Starting with the history would leave a working key exposed in the meantime.

### Q113. How do you remove a file from all history?
Subtopic: Leaked Secrets

`filter-repo` expects a fresh clone and removes the `origin` remote as a safety measure, so you add it back. The final push rewrites the shared repository, so warn the team first:

```bash
git clone git@github.com:acme/shop.git shop-clean && cd shop-clean
git filter-repo --invert-paths --path secrets.env
git log --all --oneline -- secrets.env    # should print nothing
git remote add origin git@github.com:acme/shop.git
git push --force --all origin
git push --force --tags origin
```

### Q114. What are the ways to authenticate?
Subtopic: Authentication and Signing

- A production server that only pulls `acme/shop`: a read-only **deploy key**. If the server is compromised, one repository is exposed.
- A bot that comments on pull requests in 40 repositories: a **GitHub App**. Its installation tokens expire after an hour, and it keeps working when an employee leaves.
- Your own script that lists issues: a **fine-grained token** with read access to Issues and a 30-day expiry.

### Q115. Why sign commits?
Subtopic: Authentication and Signing

### Q116. What security features does GitHub provide?
Subtopic: Platform Protections

A `.github/dependabot.yml` that opens weekly update pull requests for npm packages and for the actions used in workflows:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

Push protection works earlier: it rejects a `git push` containing a recognized token before it reaches the repository.

### Q117. How do you secure GitHub Actions workflows?
Subtopic: Platform Protections

### Q118. You committed to `main` instead of a feature branch. What now?
Subtopic: Fixing Commits

### Q119. A bad change was merged and production is broken. What do you do?
Subtopic: Recovery and Incidents

Pull request #88 was squash-merged at 15:02 and errors start at 15:05. You redeploy the previous image, and service returns. Then `main` is corrected so that the next deployment does not bring the bug back:

```bash
git switch main && git pull
git switch -c revert-88
git revert --no-edit HEAD     # HEAD is the squash commit of #88
git push -u origin revert-88
gh pr create --fill
```

For a true merge commit, add `-m 1` to the revert.

### Q120. You need to switch tasks with half-finished work.
Subtopic: Branch Workflow

You are halfway through an invoice form when an urgent bug arrives:

```text
$ git stash push -u -m "wip: invoice form"
$ git switch main                 (fix the bug on its own branch)
$ git switch feature/invoices
$ git stash list
stash@{0}: On feature/invoices: wip: invoice form
$ git stash pop
```

Without `-u`, a new file such as `InvoiceForm.js` would stay in the folder and might end up in the bug-fix commit.

### Q121. Someone force-pushed over a shared branch and lost commits. How do you recover?
Subtopic: Recovery and Incidents

You fetched after the bad force push, so `origin/main` has moved, but your local reflog remembers its earlier position:

```bash
git reflog show origin/main            # find the entry before the forced update
git branch recovered 'origin/main@{1}'
git log --oneline origin/main..recovered   # the lost commits
git push origin recovered
```

Pushing a new branch changes nobody's work. The team can then compare it with `main` and restore the commits.

### Q122. Your feature branch is far behind `main`. How do you update it?
Subtopic: Branch Workflow

See how far apart the branches are before choosing:

```text
$ git fetch
$ git rev-list --left-right --count origin/main...HEAD
48      3
```

`main` has 48 commits you lack, and you have 3 of your own. A rebase replays only those 3, so you resolve conflicts at most three times, not 48.

### Q123. You need only one commit from another branch.
Subtopic: Fixing Commits

`develop` contains a date fix that the release needs now:

```text
$ git log --oneline develop -3
d41c7e2 Add report page
a93b0f5 Fix date format in invoices
5be1c08 Add date helper
$ git switch release/2.3
$ git cherry-pick -x a93b0f5
```

If the fix calls the helper from `5be1c08`, the cherry-pick may succeed but the build fails. Pick both, oldest first: `git cherry-pick -x 5be1c08 a93b0f5`.

### Q124. The build broke somewhere in the last 200 commits. How do you find the cause?
Subtopic: Recovery and Incidents

Tag `v2.3.0` was fine and HEAD is broken. Let Git test every step for you:

```bash
git bisect start HEAD v2.3.0
git bisect run npm test
git bisect reset
```

Exit code 0 marks a commit good, 125 skips it, and most other non-zero codes mark it bad. Halving 200 commits goes 200, 100, 50, 25, 13, 7, 4, 2, 1: about 8 tests. If older commits need other packages, use a script that runs `npm ci` first.

### Q125. Git shows every line as changed, though you edited one. Why?
Subtopic: Files and Line Endings

A five-line file was re-saved with different line endings, with no other change:

```text
$ git diff --stat
 crlf.txt | 10 +++++-----
 1 file changed, 5 insertions(+), 5 deletions(-)
$ git diff --stat --ignore-space-at-eol
$ git ls-files --eol crlf.txt
i/crlf  w/lf    attr/                   crlf.txt
```

The second command prints nothing, so only the endings differ. The third confirms it: CRLF in the index (`i/`), LF in the working directory (`w/`).

### Q126. Your push fails because a file is over 100 MB, but you already deleted it. Why?
Subtopic: Files and Line Endings

A push sends every commit, not just the latest files. Find the large file in the history:

```bash
git rev-list --objects --all |
  git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' |
  sort -k2 -nr | head -3
```

If the first line is `blob 157286400 data/dump.sql` (150 MB) and only your last three commits are unpushed, `git reset --soft origin/main` followed by one new commit without the file fixes it.

### Q127. You committed with the wrong author. How do you fix it?
Subtopic: Fixing Commits

A laptop used the wrong email for 30 commits in your own, unshared repository. Put one line in a file named `authors.txt`, with the correct identity first and the old email last:

```text
Asha Rao <asha@example.com> <asha@laptop.example.com>
```

Then `git filter-repo --mailmap authors.txt` rewrites the author and committer of every matching commit, and all their hashes change.

### Q128. How do you split one large commit into smaller ones?
Subtopic: Fixing Commits

The last commit mixes a refactoring and a bug fix:

```bash
git reset HEAD~1                 # commit undone, all edits kept
git add src/utils.js
git commit -m "Extract date helper"
git add -p src/invoice.js        # answer y or n for each part
git commit -m "Fix invoice due date"
git status                       # confirm that nothing is left over
```

In `git add -p`, answer `s` to split a part that contains both changes.

### Q129. How would you set up a new team repository?
Subtopic: Team Practices

Parts of the setup can be scripted, so every new service starts the same way:

```bash
gh repo create acme/orders-api --private --add-readme --gitignore Node --clone
gh repo edit acme/orders-api \
  --delete-branch-on-merge \
  --enable-squash-merge \
  --enable-merge-commit=false \
  --enable-rebase-merge=false
```

Next, add a ruleset for `main` that requires one approval and the CI check, and give access to the `orders` team rather than to individuals.

### Q130. A pull request is 3,000 lines long. How do you handle it?
Subtopic: Team Practices

A 3,000-line "new billing" pull request can become a stack of four:

```text
#101  Move billing code, no behavior change    (1,400 lines, quick to check)
#102  Add invoice tables and migration         (300 lines)
#103  Add invoice API and tests                (800 lines, review carefully)
#104  Add the billing page                     (500 lines)
```

Each targets the branch before it. Reviewers can approve the large but mechanical move quickly and spend their time on #103.
