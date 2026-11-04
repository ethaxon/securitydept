set dotenv-load
[windows]
set shell := ["pwsh.exe", "-NoLogo", "-ExecutionPolicy", "RemoteSigned", "-CommandWithArgs"]

# With positional arguments, the recipe name is $0 on Unix and $args[0] on Windows.
recipe_args := if os() == "windows" { "@($args | Select-Object -Skip 1)" } else { '"$@"' }

import "justfiles/setup.just"
import "justfiles/dev.just"
import "justfiles/build.just"
import "justfiles/quality.just"
import "justfiles/release.just"
import "justfiles/test.just"
import "justfiles/tools.just"
