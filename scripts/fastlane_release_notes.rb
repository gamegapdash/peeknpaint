# Shared by root fastlane/Fastfile.
# Reads fastlane/RELEASE_NOTES.txt (or RELEASE_NOTES_PATH / RELEASE_NOTES env).

def release_notes_text
  path = ENV["RELEASE_NOTES_PATH"].to_s.strip
  path = File.expand_path("../fastlane/RELEASE_NOTES.txt", __dir__) if path.empty?
  path = File.expand_path(path, File.expand_path("..", __dir__)) unless path.start_with?("/")

  if File.exist?(path)
    text = File.read(path)
               .each_line
               .reject { |line| line.match?(/\A\s*#/) }
               .join
               .strip
    return text unless text.empty?
  end

  fallback = ENV["RELEASE_NOTES"].to_s.strip
  fallback.empty? ? "New build" : fallback
end
