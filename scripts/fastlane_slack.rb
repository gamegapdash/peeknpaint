# Slack Incoming Webhook after a PeekNPaint upload.
# Requires SLACK_WEBHOOK_URL in .env. Missing webhook → skip.

require "json"
require "net/http"
require "uri"

def slack_app_display_name
  name = ENV["EXPO_PUBLIC_APP_DISPLAY_NAME"].to_s.strip
  name.empty? ? "PeekNPaint" : name
end

def slack_version_name
  ENV["APP_VERSION_NAME"].to_s.strip.empty? ? "?" : ENV["APP_VERSION_NAME"].to_s.strip
end

def slack_build_number(platform)
  n = platform == :ios ? ENV["APP_BUILD_NUMBER"].to_s.strip : ENV["APP_VERSION_CODE"].to_s.strip
  n.empty? ? "?" : n
end

def slack_package_id
  id = ENV["EXPO_PUBLIC_PACKAGE_ID"].to_s.strip
  id.empty? ? "au.com.sourcecode.peeknpaint" : id
end

def slack_truncate(text, max_bytes)
  return text if text.bytesize <= max_bytes
  text.byteslice(0, max_bytes - 1) + "…"
end

def notify_slack_release!(platform:, destination:, install_url: nil)
  webhook = ENV["SLACK_WEBHOOK_URL"].to_s.strip
  if webhook.empty?
    FastlaneCore::UI.message("Slack: skip (set SLACK_WEBHOOK_URL to notify)")
    return
  end

  app = slack_app_display_name
  version = slack_version_name
  build = slack_build_number(platform)
  package_id = slack_package_id
  notes = release_notes_text
  platform_label = platform == :ios ? "iOS" : "Android"
  fallback = "#{app} #{platform_label} #{version} (#{build}) → #{destination}"

  blocks = [
    {
      type: "section",
      text: { type: "mrkdwn", text: ":rocket: *#{app}* — #{platform_label} build ready" }
    },
    {
      type: "context",
      elements: [
        { type: "mrkdwn", text: "*#{destination}*  ·  `#{package_id}`" }
      ]
    },
    { type: "divider" },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: ["*Version:* `#{version}`", "*Build:* `#{build}`", "*Platform:* #{platform_label}"].join("\n")
      }
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "*What’s new*\n```#{slack_truncate(notes.gsub('```', "'''"), 2800)}```"
      }
    }
  ]

  url = install_url.to_s.strip
  url = ENV["SLACK_IOS_INSTALL_URL"].to_s.strip if url.empty? && platform == :ios
  url = ENV["SLACK_ANDROID_INSTALL_URL"].to_s.strip if url.empty? && platform == :android

  unless url.empty?
    blocks << {
      type: "actions",
      elements: [
        {
          type: "button",
          text: { type: "plain_text", text: "Open", emoji: true },
          style: "primary",
          url: url,
          action_id: "pp_open_distribution"
        }
      ]
    }
  end

  uri = URI.parse(webhook)
  http = Net::HTTP.new(uri.host, uri.port)
  http.use_ssl = uri.scheme == "https"
  req = Net::HTTP::Post.new(uri)
  req["Content-Type"] = "application/json"
  req.body = JSON.generate({ text: fallback, blocks: blocks })
  res = http.request(req)

  if res.code.to_i.between?(200, 299)
    FastlaneCore::UI.success("Slack: notified #{destination} release")
  else
    FastlaneCore::UI.important("Slack: webhook failed (#{res.code}) #{res.body}")
  end
rescue StandardError => e
  FastlaneCore::UI.important("Slack: #{e.message}")
end
