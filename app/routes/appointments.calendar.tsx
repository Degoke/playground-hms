import type { Route } from "./+types/appointments.calendar";
import { Link, useLoaderData } from "react-router";
import { useState } from "react";
import { Title, Group, Button, Text, Card, Stack, Badge, Grid, Paper, Modal, Divider } from "@mantine/core";
import { getResources } from "~/services/fhir.service";
import { requireAuth, getCurrentUser } from "~/lib/auth";
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import '../calendar.css';

export async function loader({ request }: Route.LoaderArgs) {
  requireAuth(request);
  const currentUser = getCurrentUser(request);
  const url = new URL(request.url);
  const selectedDate = url.searchParams.get("date");
  
  const params: Record<string, unknown> = { 
    _count: 100, // Get more appointments for calendar view
    _sort: "date"
  };
  
  // Filter by practitioner if logged in as practitioner
  if (currentUser?.role === "practitioner") {
    params.practitioner = `Practitioner/${currentUser.userId}`;
  }
  
  const data = await getResources("Appointment", params);
  
  // Convert appointments to React Big Calendar format
  const calendarEvents = data.items.map((appointment: any) => ({
    id: appointment.id,
    title: appointment.description || `Appointment with ${appointment.participant?.find((p: any) => 
      p.actor?.reference?.startsWith('Patient/')
    )?.actor?.display || 'Unknown Patient'}`,
    start: new Date(appointment.start),
    end: appointment.end ? new Date(appointment.end) : new Date(new Date(appointment.start).getTime() + 60 * 60 * 1000), // Default 1 hour duration
    resource: {
      appointment,
      status: appointment.status,
      patient: appointment.participant?.find((p: any) => 
        p.actor?.reference?.startsWith('Patient/')
      )?.actor?.display || 'Unknown Patient'
    }
  }));

  // Group appointments by date for the sidebar
  const appointmentsByDate: Record<string, any[]> = {};
  data.items.forEach((appointment: any) => {
    if (appointment.start) {
      const date = appointment.start.split('T')[0]; // Get YYYY-MM-DD
      if (!appointmentsByDate[date]) {
        appointmentsByDate[date] = [];
      }
      appointmentsByDate[date].push(appointment);
    }
  });

  return { 
    appointments: data.items, 
    calendarEvents,
    appointmentsByDate, 
    selectedDate,
    currentUser 
  };
}

export default function AppointmentsCalendarPage() {
  const { appointments, calendarEvents, appointmentsByDate, selectedDate, currentUser } = useLoaderData<typeof loader>();
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [modalOpened, setModalOpened] = useState(false);
  
  // Set up the localizer for React Big Calendar
  const localizer = momentLocalizer(moment);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return '#51cf66'; // green
      case 'proposed': return '#ffd43b'; // yellow
      case 'cancelled': return '#ff6b6b'; // red
      case 'fulfilled': return '#339af0'; // blue
      default: return '#868e96'; // gray
    }
  };

  const eventStyleGetter = (event: any) => {
    const backgroundColor = getStatusColor(event.resource.status);
    return {
      style: {
        backgroundColor,
        borderRadius: '4px',
        opacity: 0.8,
        color: 'white',
        border: '0px',
        display: 'block'
      }
    };
  };

  const handleSelectEvent = (event: any) => {
    setSelectedEvent(event);
    setModalOpened(true);
  };

  const handleSelectSlot = (slotInfo: any) => {
    // You can add functionality to create new appointments here
    console.log('Selected slot:', slotInfo);
  };

  const selectedDateAppointments = selectedDate ? appointmentsByDate[selectedDate] || [] : [];

  return (
    <>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2}>Appointments Calendar</Title>
          {currentUser?.role === "practitioner" && (
            <Text size="sm" c="dimmed">Your appointments only</Text>
          )}
        </div>
        <Group>
          <Button component={Link} to="/appointments" variant="outline">
            List View
          </Button>
          <Button component={Link} to="/appointments/requests">
            Appointment Requests
          </Button>
        </Group>
      </Group>

      <Grid>
        <Grid.Col span={8}>
          <Card withBorder>
            <div style={{ height: '600px' }}>
              <Calendar
                localizer={localizer}
                events={calendarEvents}
                startAccessor="start"
                endAccessor="end"
                style={{ height: '100%' }}
                eventPropGetter={eventStyleGetter}
                onSelectEvent={handleSelectEvent}
                onSelectSlot={handleSelectSlot}
                selectable
                views={['month', 'week', 'day', 'agenda']}
                defaultView="month"
                popup
                showMultiDayTimes
              />
            </div>
          </Card>
        </Grid.Col>

        <Grid.Col span={4}>
          <Stack>
            <Card withBorder>
              <Title order={3} mb="md">Appointment Statistics</Title>
              <Stack gap="sm">
                <Group justify="space-between">
                  <Text>Total Appointments:</Text>
                  <Badge color="blue">{appointments.length}</Badge>
                </Group>
                <Group justify="space-between">
                  <Text>Confirmed:</Text>
                  <Badge color="green">
                    {appointments.filter((a: any) => a.status === 'confirmed').length}
                  </Badge>
                </Group>
                <Group justify="space-between">
                  <Text>Pending:</Text>
                  <Badge color="yellow">
                    {appointments.filter((a: any) => a.status === 'proposed').length}
                  </Badge>
                </Group>
                <Group justify="space-between">
                  <Text>Cancelled:</Text>
                  <Badge color="red">
                    {appointments.filter((a: any) => a.status === 'cancelled').length}
                  </Badge>
                </Group>
              </Stack>
            </Card>

            <Card withBorder>
              <Title order={3} mb="md">Status Legend</Title>
              <Stack gap="xs">
                <Group gap="xs">
                  <div style={{ 
                    width: '16px', 
                    height: '16px', 
                    backgroundColor: '#51cf66', 
                    borderRadius: '4px' 
                  }} />
                  <Text size="sm">Confirmed</Text>
                </Group>
                <Group gap="xs">
                  <div style={{ 
                    width: '16px', 
                    height: '16px', 
                    backgroundColor: '#ffd43b', 
                    borderRadius: '4px' 
                  }} />
                  <Text size="sm">Pending</Text>
                </Group>
                <Group gap="xs">
                  <div style={{ 
                    width: '16px', 
                    height: '16px', 
                    backgroundColor: '#ff6b6b', 
                    borderRadius: '4px' 
                  }} />
                  <Text size="sm">Cancelled</Text>
                </Group>
                <Group gap="xs">
                  <div style={{ 
                    width: '16px', 
                    height: '16px', 
                    backgroundColor: '#339af0', 
                    borderRadius: '4px' 
                  }} />
                  <Text size="sm">Completed</Text>
                </Group>
              </Stack>
            </Card>

            {selectedDate && (
              <Card withBorder>
                <Title order={3} mb="md">
                  Appointments for {new Date(selectedDate).toLocaleDateString()}
                </Title>
                {selectedDateAppointments.length > 0 ? (
                  <Stack gap="sm">
                    {selectedDateAppointments.map((appointment: any) => (
                      <Paper key={appointment.id} p="sm" withBorder>
                        <Group justify="space-between" mb="xs">
                          <Text fw={500}>{formatTime(appointment.start)}</Text>
                          <Badge color={getStatusColor(appointment.status)} size="sm">
                            {appointment.status}
                          </Badge>
                        </Group>
                        <Text size="sm" c="dimmed" mb="xs">
                          {appointment.participant?.find((p: any) => 
                            p.actor?.reference?.startsWith('Patient/')
                          )?.actor?.display || "Unknown Patient"}
                        </Text>
                        {appointment.description && (
                          <Text size="sm">{appointment.description}</Text>
                        )}
                      </Paper>
                    ))}
                  </Stack>
                ) : (
                  <Text c="dimmed">No appointments scheduled for this date</Text>
                )}
              </Card>
            )}
          </Stack>
        </Grid.Col>
      </Grid>

      {/* Event Details Modal */}
      <Modal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
        title="Appointment Details"
        size="md"
      >
        {selectedEvent && (
          <Stack gap="md">
            <Group justify="space-between">
              <Text fw={500} size="lg">{selectedEvent.title}</Text>
              <Badge color={
                selectedEvent.resource.status === 'confirmed' ? 'green' :
                selectedEvent.resource.status === 'proposed' ? 'yellow' :
                selectedEvent.resource.status === 'cancelled' ? 'red' : 'blue'
              }>
                {selectedEvent.resource.status}
              </Badge>
            </Group>

            <Divider />

            <Stack gap="sm">
              <Group>
                <Text fw={500} size="sm" c="dimmed">Patient:</Text>
                <Text size="sm">{selectedEvent.resource.patient}</Text>
              </Group>

              <Group>
                <Text fw={500} size="sm" c="dimmed">Start Time:</Text>
                <Text size="sm">{moment(selectedEvent.start).format('MMMM Do YYYY, h:mm a')}</Text>
              </Group>

              <Group>
                <Text fw={500} size="sm" c="dimmed">End Time:</Text>
                <Text size="sm">{moment(selectedEvent.end).format('MMMM Do YYYY, h:mm a')}</Text>
              </Group>

              <Group>
                <Text fw={500} size="sm" c="dimmed">Duration:</Text>
                <Text size="sm">{moment(selectedEvent.end).diff(moment(selectedEvent.start), 'minutes')} minutes</Text>
              </Group>

              {selectedEvent.resource.appointment.description && (
                <Group>
                  <Text fw={500} size="sm" c="dimmed">Description:</Text>
                  <Text size="sm">{selectedEvent.resource.appointment.description}</Text>
                </Group>
              )}

              <Group>
                <Text fw={500} size="sm" c="dimmed">Appointment ID:</Text>
                <Text size="sm" ff="monospace">{selectedEvent.resource.appointment.id}</Text>
              </Group>
            </Stack>

            <Divider />

            <Group justify="flex-end">
              <Button variant="outline" onClick={() => setModalOpened(false)}>
                Close
              </Button>
              {selectedEvent.resource.status === 'proposed' && (
                <Button color="green">
                  Approve
                </Button>
              )}
              {selectedEvent.resource.status === 'proposed' && (
                <Button color="red" variant="outline">
                  Reject
                </Button>
              )}
            </Group>
          </Stack>
        )}
      </Modal>
    </>
  );
}
