# Tightscript Class Instance State

For maintainers changing class-state validation, this page records the approved privacy rule and constructor parameter-property prohibition.

## Approved requirements

### TIGHTSCRIPT-REQ-022

- **Title:** All class instance state is private

WHEN a checked class declares a non-static instance property or accessor that is not private, THE SYSTEM SHALL report a violation. This requirement applies to every class, including DTOs; JavaScript `#private` members satisfy the requirement. Static members are outside this private-instance-state requirement. Constructor parameter properties are governed by REQ-040.

### TIGHTSCRIPT-REQ-040

- **Title:** Constructor parameter properties are prohibited

WHEN a checked class constructor declares a parameter property, THE SYSTEM SHALL report a violation, regardless of whether the parameter property is public, protected, private, or readonly. A class MUST declare an explicit instance field and assign it in the constructor instead.
