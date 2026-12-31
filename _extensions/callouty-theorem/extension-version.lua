-- Use the release version for HTML dependencies so their URLs change together.
local path = quarto.utils.resolve_path('_extension.yml')
local file = assert(io.open(path, 'r'))
local text = file:read('a')
file:close()
local version = ('\n' .. text):match('\nversion:%s*["\']?([%d%.]+)')
return assert(version, 'callouty-theorem: no version in ' .. path)
