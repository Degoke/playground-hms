# FHIR HMS Playground

A modern Healthcare Management System (HMS) playground built with React Router v7, TypeScript, and FHIR (Fast Healthcare Interoperability Resources) standards. This is a **community-driven project** designed for testing new FHIR features, experimenting with healthcare interoperability, and building innovative healthcare applications.

This playground provides a comprehensive interface for managing healthcare data including patients, practitioners, encounters, appointments, and organizational information, while serving as a testing ground for the latest FHIR capabilities and community contributions.

## 🏗️ Architecture

This application is built using:
- **React Router v7** - Modern full-stack React framework
- **TypeScript** - Type-safe development
- **Mantine UI** - Modern React components library
- **Tailwind CSS** - Utility-first CSS framework
- **FHIR R4** - Healthcare interoperability standard
- **Axios** - HTTP client for API communication

## 📁 Project Structure

```
app/
├── components/           # Reusable UI components
│   ├── AppLayout.tsx    # Main application layout with navigation
│   ├── SkeletonLoader.tsx # Loading state components
│   └── fhir-resources/  # FHIR resource-specific components
│       ├── ResourceCard.tsx      # Base resource card component
│       ├── PatientCard.tsx       # Patient resource display
│       ├── PractitionerCard.tsx  # Practitioner resource display
│       ├── EncounterCard.tsx     # Encounter resource display
│       ├── ObservationCard.tsx   # Observation resource display
│       ├── DiagnosticReportCard.tsx # Diagnostic report display
│       ├── MedicationStatementCard.tsx # Medication display
│       ├── AllergyIntoleranceCard.tsx # Allergy information
│       ├── ConditionCard.tsx     # Medical conditions
│       ├── ProcedureCard.tsx     # Medical procedures
│       ├── LocationCard.tsx      # Healthcare locations
│       └── OrganizationCard.tsx  # Healthcare organizations
├── hooks/               # Custom React hooks
│   └── useNavigationState.ts # Navigation state management
├── lib/                 # Utility libraries
│   └── auth.ts         # Authentication utilities
├── routes/              # Application routes and pages
│   ├── home.tsx        # Dashboard/home page
│   ├── login.tsx       # User authentication
│   ├── logout.tsx      # User logout
│   ├── patients.tsx    # Patient management
│   ├── patients.new.tsx # Create new patient
│   ├── patients.$patientId.tsx # Patient details
│   ├── practitioners.tsx # Practitioner management
│   ├── practitioners.new.tsx # Create new practitioner
│   ├── practitioners.$practitionerId.tsx # Practitioner details
│   ├── encounters.tsx  # Encounter management
│   ├── encounters.new.tsx # Create new encounter
│   ├── appointments.tsx # Appointment management
│   ├── appointments.requests.tsx # Appointment requests
│   ├── appointments.calendar.tsx # Calendar view
│   └── organization.tsx # Organization management
├── services/            # API services
│   └── fhir.service.ts # FHIR API client and utilities
├── welcome/             # Welcome page components
│   ├── welcome.tsx     # Welcome page component
│   ├── logo-dark.svg   # Dark theme logo
│   └── logo-light.svg  # Light theme logo
├── app.css             # Global application styles
├── calendar.css        # Calendar-specific styles
├── root.tsx            # Root component and layout
└── routes.ts           # Route configuration
```

## 🔐 Authentication & Authorization

The application implements role-based access control with three user roles:

- **Super Admin** - Full system access
- **Admin** - Administrative access to most features
- **Practitioner** - Limited access to patient and encounter data

Authentication is handled through the `auth.ts` utility, and role-based navigation is implemented in the `AppLayout` component.

## 🏥 FHIR Integration

The application integrates with FHIR R4 servers through the `fhir.service.ts` module, providing:

- **Resource Management**: CRUD operations for all FHIR resources
- **Bundle Processing**: Handles FHIR Bundle responses with pagination
- **Search Capabilities**: Advanced search with multiple parameters
- **Error Handling**: Comprehensive error handling for API failures

### Supported FHIR Resources

- **Patient** - Patient demographics and information
- **Practitioner** - Healthcare provider information
- **Encounter** - Patient visits and interactions
- **Observation** - Clinical measurements and findings
- **DiagnosticReport** - Laboratory and imaging results
- **MedicationStatement** - Medication information
- **AllergyIntolerance** - Patient allergies
- **Condition** - Medical conditions and diagnoses
- **Procedure** - Medical procedures performed
- **Location** - Healthcare facility information
- **Organization** - Healthcare organization details

## 🎨 UI Components

The application uses Mantine UI components with a consistent design system:

- **AppShell** - Main application layout with header and navigation
- **Cards** - Resource display components with consistent styling
- **Forms** - Form components for data entry
- **Navigation** - Role-based navigation menu
- **Calendar** - Appointment scheduling interface
- **Badges** - Status indicators and role displays

## 🚀 Getting Started

### Prerequisites

- Node.js 18.x or 20.x
- npm or yarn
- Access to a FHIR R4 server (we recommend ByteEngine for easy setup)

### Setting up a FHIR Server with ByteEngine

The easiest way to get started is by setting up a free FHIR server on ByteEngine:

1. **Sign up for ByteEngine**
   - Visit [ByteEngine](https://byteengine.boolbyte.com) and create a free account
   - Complete the registration process

2. **Create a New FHIR Server**
   - Log into your ByteEngine dashboard
   - Click "Create New Server" or "New Project"
   - Choose "FHIR R4 Server" as your server type
   - Give your server a name (e.g., "My HMS Playground")

3. **Get Your Server Credentials**
   - Once your server is created, navigate to the "Settings" or "API" section
   - Copy your **Server URL** (it will look like: `https://your-server.byteengine.com/fhir`)
   - Copy your **API Key** (for authentication)

4. **Configure Your Environment**
   - Create a `.env` file in the project root:

```env
VITE_FHIR_BASE_URL=https://your-server.byteengine.com/fhir
VITE_FHIR_TOKEN=your-api-key-here
```

### Alternative FHIR Server Options

If you prefer other FHIR servers, you can also use:
- **HAPI FHIR** - Open source FHIR server
- **Microsoft FHIR Server** - Azure-based FHIR service
- **AWS HealthLake** - Managed FHIR service
- **Google Cloud Healthcare API** - FHIR-compatible service

### Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type checking
npm run typecheck

# Build for production
npm run build
```

## 📱 Features

### Patient Management
- View patient list with search and filtering
- Create new patient records
- View detailed patient information
- Access patient encounters and medical history

### Practitioner Management
- Manage healthcare provider information
- Role-based access control
- Practitioner profile management

### Encounter Management
- Track patient visits and interactions
- Link encounters to patients and practitioners
- View encounter details and associated resources

### Appointment System
- Schedule and manage appointments
- Calendar view for appointment visualization
- Appointment request management

### Organization Management
- Manage healthcare organization information
- Location and facility management

## 🔧 Configuration

The application can be configured through environment variables:

- `VITE_FHIR_BASE_URL` - FHIR server base URL
- `VITE_FHIR_TOKEN` - Authentication token (if required)

## 🧪 Testing

The application includes GitHub Actions for continuous integration:

- Automated builds on push to any branch
- Type checking with TypeScript
- Build verification across Node.js versions

## 📚 FHIR Standards

This application follows FHIR R4 standards and implements:

- RESTful API interactions
- JSON format for data exchange
- Standard FHIR resource structures
- Bundle processing for pagination
- Search parameter handling

## 🎯 Playground Features & Testing

This playground is designed for:

- **Testing New FHIR Features**: Experiment with the latest FHIR R4 capabilities
- **Healthcare Interoperability**: Test data exchange between different systems
- **UI/UX Innovation**: Build and test new healthcare user interfaces
- **Integration Testing**: Validate FHIR implementations and workflows
- **Educational Purposes**: Learn FHIR standards through hands-on development
- **Community Experiments**: Try out new ideas and share with the community

### What You Can Build

- New FHIR resource types and displays
- Advanced search and filtering capabilities
- Custom healthcare workflows
- Integration with external healthcare systems
- Mobile-responsive healthcare applications
- Real-time data visualization
- AI/ML integration for healthcare data

## 🤝 Contributing

We welcome contributions from the community! This is a playground project where everyone can experiment, learn, and build together.

### How to Contribute

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Make your changes** - experiment freely!
4. **Test your changes** - ensure type checking passes
5. **Submit a pull request** with a clear description

### Contribution Ideas

- **New FHIR Resource Components**: Add support for additional FHIR resources
- **Enhanced UI Components**: Improve existing components or create new ones
- **Advanced Search Features**: Build sophisticated search and filtering
- **Data Visualization**: Create charts and graphs for healthcare data
- **Mobile Optimization**: Improve mobile experience
- **Accessibility**: Enhance accessibility features
- **Documentation**: Improve docs and add examples
- **Testing**: Add unit tests and integration tests
- **Performance**: Optimize loading and rendering
- **New Features**: Propose and build entirely new functionality

### Community Guidelines

- Be respectful and inclusive
- Share knowledge and help others learn
- Experiment freely - this is a playground!
- Document your experiments and findings
- Ask questions and provide feedback

## 📄 License

This project is part of the BoolByte playground and is intended for educational, development, and community experimentation purposes. Feel free to use, modify, and contribute to help build the future of healthcare technology!
