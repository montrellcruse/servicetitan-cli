# frozen_string_literal: true

# Installs the ServiceTitan API command-line client.
class ServicetitanCli < Formula
  desc "First-party quality CLI for the ServiceTitan API"
  homepage "https://github.com/montrellcruse/servicetitan-cli"
  url "https://registry.npmjs.org/@rowvyn/servicetitan-cli/-/servicetitan-cli-0.4.5.tgz"
  sha256 "63b4c82c22e12e6659845820d4fd4cd828d6898e84534ad560cd53c67acbd9c9"
  license "MIT"

  depends_on "python@3.14" => :build
  depends_on "node"

  on_linux do
    depends_on "pkgconf" => :build
    depends_on "libsecret"
  end

  def install
    # Install from the published shrinkwrap. Only keytar needs a native build.
    system "npm", "ci", "--omit=dev", *std_npm_args(prefix: false)
    cd "node_modules/keytar" do
      system "npm", "run", "build", "--ignore-scripts", "--", "--nodedir=#{Formula["node"].opt_prefix}"
    end
    libexec.install "bin", "dist", "node_modules", "package.json"
    bin.install_symlink libexec/"bin/run.js" => "st"
  end

  test do
    output = shell_output("#{bin}/st --version")
    assert_match "0.4.5", output
    assert_match "--technician", shell_output("#{bin}/st payroll list --help")
  end
end
