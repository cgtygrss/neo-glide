import XCTest

// External UI harness: installed native Release app, normal controls only.
final class Capture: XCTestCase {
 let app = XCUIApplication(bundleIdentifier: "com.cgtygrssgame.neonglide")
 func button(_ label:String)->XCUIElement { app.buttons.matching(identifier:label).firstMatch }
 func tap(_ label:String) {
  let b=button(label)
  XCTAssertTrue(b.waitForExistence(timeout:20),"Missing \(label): \(app.debugDescription)")
  b.tap()
 }
 func capture(_ name:String) {
  let a=XCTAttachment(screenshot:XCUIScreen.main.screenshot())
  a.name="ci-smoke-"+name; a.lifetime = .keepAlways; add(a)
 }
 func testReleaseNavigationAndFlight() {
  continueAfterFailure=false
  XCUIDevice.shared.orientation = .landscapeLeft
  app.launchArguments += ["-AppleLanguages", "(en)", "-AppleLocale", "en_US"]
  addUIInterruptionMonitor(withDescription:"Optional tracking consent") { alert in
   for name in ["Ask App Not to Track","Uygulama Beni Takip Etmesin"] {
    let deny=alert.buttons[name];if deny.exists {deny.tap();return true}
   }
   return false
  }
  app.launch()
  let welcomeContinue = app.buttons.matching(NSPredicate(format:"label IN %@", ["I accept the terms", "Koşulları kabul ediyorum"])).firstMatch
  XCTAssertTrue(welcomeContinue.waitForExistence(timeout:40),app.debugDescription)
  XCTAssertFalse(button("Play").exists,"The welcome dialog should keep the hangar behind it")
  welcomeContinue.tap()
  XCTAssertTrue(button("Play").waitForExistence(timeout:40),app.debugDescription)
  let youngerChoice = app.buttons.matching(NSPredicate(format:"label IN %@", ["Under 13", "13 yaş altı"])).firstMatch
  XCTAssertFalse(youngerChoice.exists,"First launch must not ask for an age range")
  let system=XCUIApplication(bundleIdentifier:"com.apple.springboard")
  for name in ["Ask App Not to Track","Uygulama Beni Takip Etmesin"] {
   let deny=system.buttons[name];if deny.waitForExistence(timeout:2){deny.tap()}
  }
  capture("01-home")
  tap("Pilot career"); tap("Account")
  let onlineButton = app.buttons.matching(NSPredicate(format:"label IN %@", ["Enable online features", "Çevrimiçi özellikleri aç"])).firstMatch
  XCTAssertTrue(onlineButton.waitForExistence(timeout:20),app.debugDescription)
  onlineButton.tap()
  XCTAssertTrue(youngerChoice.waitForExistence(timeout:10),app.debugDescription)
  capture("01-age-only-at-account")
  youngerChoice.tap()
  XCTAssertFalse(onlineButton.exists,"A younger selection must remain local")
  tap("Back to home")
  let settings = app.buttons.matching(NSPredicate(format:"label IN %@", ["Settings", "Ayarlar"])).firstMatch
  XCTAssertTrue(settings.waitForExistence(timeout:20),app.debugDescription)
  settings.tap()
  XCTAssertTrue(app.staticTexts["NEO GLIDE · v__NEO_GLIDE_VERSION__"].waitForExistence(timeout:5),app.debugDescription)
  capture("02-settings-version")
  let closeSettings = app.buttons.matching(NSPredicate(format:"label IN %@", ["Close settings", "Ayarları kapat"])).firstMatch
  XCTAssertTrue(closeSettings.waitForExistence(timeout:20),app.debugDescription)
  closeSettings.tap()
  tap("Garage")
  XCTAssertFalse(button("Credits").exists,"Family play must not expose paid credit packs")
  tap("Ships");tap("Next ship");capture("03-ships")
  tap("Galaxies");capture("04-galaxies")
  tap("Back to home");tap("Play")
  let boost=button("Boost — hold to rise")
  XCTAssertTrue(boost.waitForExistence(timeout:15),app.debugDescription)
  wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"enabled == true"),object:boost)],timeout:10)
  // READY remains frozen: verify pause/resume before a short live flight.
  tap("Pause flight")
  XCTAssertTrue(app.staticTexts["Flight paused"].waitForExistence(timeout:5),app.debugDescription)
  capture("05-pause")
  tap("Keep flying")
  wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"enabled == true"),object:boost)],timeout:10)
  boost.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:0.5)).press(forDuration:0.6)
  // Let a real flight end naturally instead of racing a second XCTest command.
  XCTAssertTrue(button("Play again").waitForExistence(timeout:60), app.debugDescription)
  let distance = app.staticTexts.matching(NSPredicate(format:"label MATCHES %@", "^[1-9][0-9, .]* m$")).firstMatch
  XCTAssertTrue(distance.waitForExistence(timeout:10), app.debugDescription)
  capture("06-flight-results")
  tap("Back to home")
  tap("Play")
  XCTAssertTrue(boost.waitForExistence(timeout:20), app.debugDescription)
  wait(for:[XCTNSPredicateExpectation(predicate:NSPredicate(format:"enabled == true"),object:boost)],timeout:15)
  tap("Pause flight")
  XCTAssertTrue(app.staticTexts["Flight paused"].waitForExistence(timeout:10), app.debugDescription)
  // Lifecycle checks end the test, avoiding stale WebKit AX objects after rotation.
  XCUIDevice.shared.press(.home)
  app.activate()
  XCTAssertTrue(app.staticTexts["Flight paused"].waitForExistence(timeout:15), app.debugDescription)
  capture("07-background-preserves-pause")
  XCUIDevice.shared.orientation = .landscapeRight
  XCTAssertTrue(app.staticTexts["Flight paused"].waitForExistence(timeout:10), app.debugDescription)
  capture("08-rotation-preserves-pause")
 }
}
