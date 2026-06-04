User Persona: Showroom Managers, Insurance Underwriters, and Claims Administrators.


Feature 1.1: Vehicle Intake, Risk Assessment & Insurance Configuration

	Description: Allows administrators to register a newly acquired secondhand car, evaluate its risk metrics, and attach pre-approved insurance tiers to it before it goes live on the marketplace.

	Functional Requirements:

		Car Registration Form: Fields for VIN (Vehicle Identification Number), Make, Model, Year, Mileage (Odometer), Engine Condition, and base Vehicle Cost.

		Risk Evaluation Engine: A backend rule-processor that categorizes the vehicle risk profile based on age and mileage (e.g., Age > 10 years or Mileage > 150,000 km automatically flags the car as "High Risk”).

		Package Configuration Interface: Admins can toggle and customize three pre-set insurance packages for the vehicle:

			Basic (Legal Minimum): Third-party liability only. (Disables car return feature).

			Comprehensive: Covers accident damages + basic theft.

			Premium (with Return Policy): Full comprehensive coverage + Mechanical Breakdown Insurance + activates the eligibility for the Car Return Window.

		Publishing Control: A button to set the car status to Active, pushing it directly to the customer-facing site with its unique insurance configurations.

Feature 1.2: Return & Insurance Cancellation Request Management

	Description: A dedicated portal for administrators to audit and manage vehicles that customers are attempting to return under their premium insurance clauses.

	Functional Requirements:

		Queue Management: A dashboard displaying all pending return requests sorted by submission date and urgency.

		Audit & Inspection View: Displays the customer's return justification, current mileage at return, and uploaded photos of the car's current condition.

		Cross-Reference Tool: Side-by-side visual comparison showing the car’s condition photos at initial intake vs. its condition photos at the time of the return request.

		Action Rules (Approve/Reject)

			Approve: Updates car status back to In Stock, sets the user's policy to Terminated, and triggers a mock refund calculation (Premium refunded pro-rata, car cost refunded minus a restocking fee).

			Reject: Mandates entry of a rejection reason (e.g., "Odometer limit exceeded", "New collision damage found"). Sends an automated rejection notice to the user.

Feature 2.1: Vehicle Marketplace & Interactive Insurance Checkout	

Description: Enables customers to browse available certified used cars, view their conditions, dynamically select insurance packages, and finalize the purchase.

Functional Requirements:

	Inventory Catalog: A clean grid layout displaying available cars, emphasizing that they are "Insured & Certified.”

	Vehicle Detail Page (VDP): Displays vehicle specs, mileage, condition history charts, and an Interactive Insurance Selector Widget.		

	Insurance Selector Widget: A 3-column card UI allowing the user to select their coverage tier (Basic, Comprehensive, Premium).

		Visual Cue: The Premium Tier must explicitly highlight a badge: "Includes 7-Day Money-Back Return Policy”. ﻿

	Checkout & Binding Engine: A multi-step form capturing the buyer's Driver's License details, mapping it to the selected car, processing a mock payment, and instantly generating a downloadable Digital Insurance Policy (PDF) and Bill of Sale. ﻿

Feature 2.2: Insured Car Return Initiation

	Description: Provides a seamless interface for users who bought the eligible Premium package to initiate a vehicle return if they are unsatisfied within the allowed window.

	Functional Requirements:

	Eligibility Check: The system dynamically checks if the current date is within the allowed window (e.g., < 7 days from purchase date) and validates that the car was bought with a package supporting returns. If ineligible, the "Return Vehicle" button is hidden or greyed out.

	Return Request Wizard: A 3-step guided form for the user:

		Reasoning: Dropdown select for return reason (e.g., mechanical issue, change of mind, performance issues) + text description area.
		Odometer Verification: User must input the current odometer reading (system validates against a threshold rule, ensuring they haven't driven over an allowed limit, e.g., 500 km post-purchase).
		Evidence Upload: Drag-and-drop area requiring the upload of 4 mandatory photos (Front, Back, Left Side, Right Side) to verify no new accidents have occurred.
	Status Tracker: A real-time timeline visualizer showing the progress of their request (Submitted -> Under Showroom Review -> Approved/Rejected).

Technical Workflow Entity Relationship Diagram (ERD) Guide

For the developers constructing the database structure, the system must maintain strict relational integrity across these primary tables:

	Users: Stores customer profiles and admin roles.

	Cars: Stores vehicle properties, history records, VIN, and current statuses (Available, Sold, Pending_Return).

	Insurance_Packages: Core lookup configurations mapping coverage limits and pricing multipliers to specific cars.

	Policies: The binding table created upon checkout linking a User, a Car, and an Insurance_Package together with timestamps.

	Return_Requests: Tracks the life cycle of a return event, linking a Policy to an administrative decision log.