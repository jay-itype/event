import React, { createContext, useContext, useState, useEffect } from 'react';

const EventContext = createContext({
  events: [],
  bookings: [],
  venues: [],
  expenses: [],
  requests: [],
  billingRequests: [],
  teams: [],
  inventory: [],
  allotments: [],
  addTeam: () => ({ success: false }),
  deleteTeam: () => ({ success: false }),
  updateTeam: () => ({ success: false }),
  addEvent: () => ({ success: false, event: null }),
  updateEvent: () => ({ success: false }),
  deleteEvent: () => ({ success: false }),
  bookEvent: () => ({ success: false }),
  cancelBooking: () => ({ success: false }),
  checkInAttendee: () => ({ success: false }),
  addExpense: () => ({ success: false }),
  removeExpense: () => ({ success: false }),
  checkScheduleConflict: () => ({ conflict: false }),
  getEventBookings: () => [],
  getUserBookings: () => [],
  addVenue: () => ({ success: false }),
  addClientRequest: () => ({ success: false }),
  updateRequestStatus: () => ({ success: false }),
  requestPayment: () => ({ success: false }),
  payBillingRequest: () => ({ success: false }),
  addInventoryItem: () => ({ success: false }),
  updateInventoryItem: () => ({ success: false }),
  deleteInventoryItem: () => ({ success: false }),
  allotInventoryItem: () => ({ success: false }),
  removeAllotment: () => ({ success: false }),
});

export const useEventContext = () => useContext(EventContext);

export const EventProvider = ({ children }) => {
  const [teams, setTeams] = useState(() => {
    const saved = localStorage.getItem('teams');
    return saved ? JSON.parse(saved) : [
      { id: 'team-1', name: 'Alpha Events Team', managerId: 'event-manager-id', memberIds: [] },
      { id: 'team-2', name: 'Beta Production Team', managerId: 'finance-manager-id', memberIds: [] }
    ];
  });

  const [venues, setVenues] = useState(() => {
    const saved = localStorage.getItem('venues');
    return saved ? JSON.parse(saved) : [
      { id: 'v1', name: 'Grand Arena Ground', type: 'Grounds', capacity: 5000, fee: 1500 },
      { id: 'v2', name: 'Royal Symphony Auditorium', type: 'Auditoriums', capacity: 600, fee: 800 },
      { id: 'v3', name: 'Diamond Plaza Hall', type: 'Indoor Halls', capacity: 150, fee: 300 },
      { id: 'v4', name: 'Sunset Amphitheater', type: 'Outdoor Venues', capacity: 1200, fee: 600 },
    ];
  });

  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('events');
    return saved ? JSON.parse(saved) : [
      {
        id: '1',
        title: 'Rock Anthem Live 2026',
        date: '2026-06-15',
        time: '18:00',
        duration: 3, // Hours
        capacity: 1200,
        booked: 8,
        price: 49, // Ticket Price in USD
        location: 'Sunset Amphitheater',
        venueId: 'v4',
        category: 'Concert events',
        description: 'Get ready for the ultimate rock experience featuring top charts bands and immersive laser shows!',
        published: true,
        createdBy: 'super-admin-id',
        progressStage: 'Venue Booking Secured', // Initial live progress
        teamId: 'team-1'
      },
      {
        id: '2',
        title: 'Championship Football Cup',
        date: '2026-06-20',
        time: '15:00',
        duration: 4,
        capacity: 4000,
        booked: 12,
        price: 25,
        location: 'Grand Arena Ground',
        venueId: 'v1',
        category: 'Sports events',
        description: 'Annual inter-state college championship finals live stadium match. Food stands and fan merchandise available.',
        published: true,
        createdBy: 'event-manager-id',
        progressStage: 'Planning & Setup',
        teamId: 'team-1'
      },
      {
        id: '3',
        title: 'Global Fintech Summit 2026',
        date: '2026-07-05',
        time: '09:00',
        duration: 8,
        capacity: 450,
        booked: 5,
        price: 299,
        location: 'Royal Symphony Auditorium',
        venueId: 'v2',
        category: 'Corporate events',
        description: 'Keynotes, panels, and networking focused on future financial technologies, digital banking, and AI algorithms.',
        published: true,
        createdBy: 'super-admin-id',
        progressStage: 'Catering & Vendors Finalized',
        teamId: 'team-2'
      },
      {
        id: '4',
        title: 'Charity Food Festival',
        date: '2026-07-12',
        time: '11:00',
        duration: 6,
        capacity: 150,
        booked: 3,
        price: 0, // Free event
        location: 'Diamond Plaza Hall',
        venueId: 'v3',
        category: 'Community events',
        description: 'Local chef delicacies exhibition, organic farmers counters, and live acoustic music sessions supporting community kitchens.',
        published: false, // Unpublished draft event
        createdBy: 'event-manager-id',
        progressStage: 'Planning & Setup',
        teamId: 'team-1'
      }
    ];
  });

  const [bookings, setBookings] = useState(() => {
    const saved = localStorage.getItem('bookings');
    if (saved) return JSON.parse(saved);

    const mockBookings = [];
    const eventIds = ['1', '2', '3', '4'];
    const names = ['John Doe', 'Jane Smith', 'Alice Cooper', 'Bob Marley', 'Charlie Brown', 'David Gilmour', 'Emily Watson'];
    
    eventIds.forEach((eId) => {
      const count = eId === '1' ? 8 : eId === '2' ? 12 : eId === '3' ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const uIdx = i % names.length;
        mockBookings.push({
          id: `mock-${eId}-${i}`,
          eventId: eId,
          userId: `mock-user-${i}`,
          userName: names[uIdx],
          userEmail: `${names[uIdx].toLowerCase().replace(' ', '')}@gmail.com`,
          userPhone: '+91999999999' + i,
          notes: 'Standard Reservation.',
          status: 'confirmed',
          checkedIn: i % 3 === 0,
          timestamp: new Date(Date.now() - (i * 24 * 3600 * 1000)).toISOString()
        });
      }
    });

    return mockBookings;
  });

  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem('expenses');
    return saved ? JSON.parse(saved) : [
      { id: 'e1', eventId: '1', name: 'Artist fee & travel', amount: 8000, category: 'Production' },
      { id: 'e2', eventId: '1', name: 'Sound system rental', amount: 3500, category: 'Equipment' },
      { id: 'e3', eventId: '2', name: 'Stadium Security guard staff', amount: 5000, category: 'Operations' },
      { id: 'e4', eventId: '2', name: 'Logos Printing & trophies', amount: 1500, category: 'Marketing' },
      { id: 'e5', eventId: '3', name: 'Catering & refreshments buffet', amount: 9000, category: 'Catering' },
      { id: 'e6', eventId: '3', name: 'Brochure printing', amount: 2000, category: 'Marketing' }
    ];
  });

  const [requests, setRequests] = useState(() => {
    const saved = localStorage.getItem('requests');
    return saved ? JSON.parse(saved) : [
      {
        id: 'req-1',
        userId: 'client-id',
        userName: 'Clark Kent',
        type: 'Event inquiry',
        title: 'VIP ticket seating options',
        message: 'Are there backstage passes or meet-and-greet tickets available for the rock festival?',
        status: 'pending',
        response: '',
        timestamp: new Date(Date.now() - 3600 * 1000 * 2).toISOString()
      },
      {
        id: 'req-2',
        userId: 'client-id',
        userName: 'Clark Kent',
        type: 'Venue booking request',
        title: 'Private technical seminar',
        message: 'Requesting to reserve Diamond Plaza Hall for a corporate tech panel in July.',
        status: 'approved',
        response: 'Approved! The hall has been reserved for your seminar layout.',
        timestamp: new Date(Date.now() - 3600 * 1000 * 24).toISOString()
      }
    ];
  });

  const [billingRequests, setBillingRequests] = useState(() => {
    const saved = localStorage.getItem('billingRequests');
    return saved ? JSON.parse(saved) : [
      {
        id: 'bill-1',
        eventId: '1',
        clientEmail: 'user@evntify.com',
        amount: 2500,
        dueStatus: 'due', // 'due', 'paid'
        requestedByRole: 'super_admin', // 'super_admin', 'event_manager'
        requestedByName: 'Alex Mercer (Admin)',
        timestamp: new Date(Date.now() - 3600 * 1000 * 5).toISOString()
      }
    ];
  });

  const [inventory, setInventory] = useState(() => {
    const saved = localStorage.getItem('inventory');
    return saved ? JSON.parse(saved) : [
      { id: 'inv-1', name: 'Sound System 1000W', sku: 'SND-1000W-01', category: 'Audio', totalQty: 10, availableQty: 10, description: 'High-power speakers & subwoofers' },
      { id: 'inv-2', name: 'LED Par Stage Lights', sku: 'LGT-PAR-50', category: 'Lighting', totalQty: 50, availableQty: 50, description: 'DMX controlled multi-color LED wash lights' },
      { id: 'inv-3', name: 'Round Dining Tables', sku: 'FUR-TBL-RND', category: 'Furniture', totalQty: 100, availableQty: 100, description: '60-inch round banquet tables' },
      { id: 'inv-4', name: 'Premium Banquet Chairs', sku: 'FUR-CHR-BAN', category: 'Furniture', totalQty: 500, availableQty: 500, description: 'Stackable padded chairs' },
      { id: 'inv-5', name: 'Projector & Screen Kit', sku: 'AV-PRJ-HD', category: 'Audio/Visual', totalQty: 5, availableQty: 5, description: '5000 lumens HD projector + pull-up screen' }
    ];
  });

  const [allotments, setAllotments] = useState(() => {
    const saved = localStorage.getItem('allotments');
    return saved ? JSON.parse(saved) : [];
  });
  const syncToMongo = (collection, data) => {
    if (window.electronAPI && window.electronAPI.getMongoStatus) {
      window.electronAPI.getMongoStatus().then(res => {
        if (res.status === 'connected' && window.electronAPI.saveMongoData) {
          window.electronAPI.saveMongoData(collection, data).catch(err => {
            console.error(`Error auto-syncing ${collection} to MongoDB:`, err);
          });
        }
      });
    }
  };

  useEffect(() => {
    localStorage.setItem('venues', JSON.stringify(venues));
    syncToMongo('venues', venues);
  }, [venues]);

  useEffect(() => {
    localStorage.setItem('events', JSON.stringify(events));
    syncToMongo('events', events);
  }, [events]);

  useEffect(() => {
    localStorage.setItem('bookings', JSON.stringify(bookings));
    syncToMongo('bookings', bookings);
  }, [bookings]);

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
    syncToMongo('expenses', expenses);
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('requests', JSON.stringify(requests));
    syncToMongo('requests', requests);
  }, [requests]);

  useEffect(() => {
    localStorage.setItem('billingRequests', JSON.stringify(billingRequests));
    syncToMongo('billingRequests', billingRequests);
  }, [billingRequests]);

  useEffect(() => {
    localStorage.setItem('teams', JSON.stringify(teams));
    syncToMongo('teams', teams);
  }, [teams]);

  useEffect(() => {
    localStorage.setItem('inventory', JSON.stringify(inventory));
    syncToMongo('inventory', inventory);
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('allotments', JSON.stringify(allotments));
    syncToMongo('allotments', allotments);
  }, [allotments]);

  // Conflict checking logic
  const checkScheduleConflict = (venueId, date, time, durationHours = 3, excludeEventId = null) => {
    const targetStart = new Date(`${date}T${time}:00`);
    const targetEnd = new Date(targetStart.getTime() + (durationHours * 60 * 60 * 1000));

    const conflicts = events.filter(e => {
      if (e.venueId !== venueId) return false;
      if (excludeEventId && e.id === excludeEventId) return false;
      if (e.date !== date) return false;

      const eventStart = new Date(`${e.date}T${e.time}:00`);
      const eventEnd = new Date(eventStart.getTime() + ((e.duration || 3) * 60 * 60 * 1000));

      return (targetStart < eventEnd && targetEnd > eventStart);
    });

    if (conflicts.length > 0) {
      return {
        conflict: true,
        message: `Schedule Clash! "${conflicts[0].title}" is already scheduled at this venue from ${conflicts[0].time} for ${conflicts[0].duration || 3} hours.`
      };
    }

    return { conflict: false };
  };

  const addEvent = (eventData) => {
    const conflictResult = checkScheduleConflict(
      eventData.venueId,
      eventData.date,
      eventData.time,
      eventData.duration || 3
    );
    if (conflictResult.conflict) {
      return { success: false, message: conflictResult.message };
    }

    const activeVenue = venues.find(v => v.id === eventData.venueId);
    const location = activeVenue ? activeVenue.name : (eventData.location || 'Assigned Venue');

    const newEvent = {
      ...eventData,
      id: Date.now().toString(),
      location,
      booked: 0,
      teamId: eventData.teamId || ''
    };
    setEvents(prev => [...prev, newEvent]);
    return { success: true, event: newEvent };
  };

  const updateEvent = (eventId, updates) => {
    if (updates.date || updates.time || updates.venueId || updates.duration) {
      const current = events.find(e => e.id === eventId);
      const conflictResult = checkScheduleConflict(
        updates.venueId || current.venueId,
        updates.date || current.date,
        updates.time || current.time,
        updates.duration || current.duration,
        eventId
      );
      if (conflictResult.conflict) {
        return { success: false, message: conflictResult.message };
      }
    }

    let locationUpdate = {};
    if (updates.venueId) {
      const activeVenue = venues.find(v => v.id === updates.venueId);
      if (activeVenue) {
        locationUpdate = { location: activeVenue.name };
      }
    }

    setEvents(prev => prev.map(e => e.id === eventId ? { ...e, ...updates, ...locationUpdate } : e));
    return { success: true };
  };

  const deleteEvent = (eventId) => {
    setEvents(prev => prev.filter(e => e.id !== eventId));
    setBookings(prev => prev.filter(b => b.eventId !== eventId));
    setExpenses(prev => prev.filter(ex => ex.eventId !== eventId));
    return { success: true };
  };

  const bookEvent = (eventId, attendeeData, userId) => {
    const eventIndex = events.findIndex(e => e.id === eventId);
    if (eventIndex === -1) return { success: false, message: 'Event not found' };

    const event = events[eventIndex];
    if (event.booked >= event.capacity) {
      return { success: false, message: 'Event is fully booked' };
    }

    if (userId && userId !== 'guest') {
      const alreadyBooked = bookings.find(b => b.eventId === eventId && b.userId === userId);
      if (alreadyBooked) {
        return { success: false, message: 'You have already registered for this event.' };
      }
    }

    const newBooking = {
      id: Date.now().toString(),
      eventId,
      userId: userId || 'guest',
      userName: attendeeData.name,
      userEmail: attendeeData.email,
      userPhone: attendeeData.phone || '',
      notes: attendeeData.notes || '',
      status: 'confirmed',
      checkedIn: false,
      timestamp: new Date().toISOString()
    };

    setBookings(prev => [...prev, newBooking]);

    const updatedEvents = [...events];
    updatedEvents[eventIndex] = { ...event, booked: event.booked + 1 };
    setEvents(updatedEvents);

    return { success: true, message: 'Booking confirmed!', booking: newBooking, event };
  };

  const cancelBooking = (bookingId) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return { success: false, message: 'Booking not found' };

    setBookings(prev => prev.filter(b => b.id !== bookingId));

    setEvents(prev => prev.map(e => {
      if (e.id === booking.eventId) {
        return { ...e, booked: Math.max(0, e.booked - 1) };
      }
      return e;
    }));

    return { success: true, message: 'Booking cancelled.' };
  };

  const checkInAttendee = (bookingId, checkedInState) => {
    setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, checkedIn: checkedInState } : b));
    return { success: true };
  };

  const addExpense = ({ eventId, name, amount, category }) => {
    const newExpense = {
      id: Date.now().toString(),
      eventId,
      name,
      amount: parseFloat(amount) || 0,
      category
    };
    setExpenses(prev => [...prev, newExpense]);
    return { success: true };
  };

  const removeExpense = (expenseId) => {
    setExpenses(prev => prev.filter(ex => ex.id !== expenseId));
    return { success: true };
  };

  const getEventBookings = (eventId) => {
    return bookings.filter(b => b.eventId === eventId);
  };

  const getUserBookings = (userId) => {
    return bookings.filter(b => b.userId === userId);
  };

  // Add Dynamic Venue
  const addVenue = ({ name, type, capacity, fee }) => {
    const newVenue = {
      id: `v-${Date.now()}`,
      name,
      type,
      capacity: parseInt(capacity, 10) || 100,
      fee: parseFloat(fee) || 0
    };
    setVenues(prev => [...prev, newVenue]);
    return { success: true, venue: newVenue };
  };

  // Submit Client request
  const addClientRequest = (requestData) => {
    const newRequest = {
      ...requestData,
      id: `req-${Date.now()}`,
      status: 'pending',
      response: '',
      timestamp: new Date().toISOString()
    };
    setRequests(prev => [newRequest, ...prev]);
    return { success: true, request: newRequest };
  };

  // Update request response/status
  const updateRequestStatus = (requestId, status, response = '') => {
    setRequests(prev => prev.map(r => r.id === requestId ? { ...r, status, response } : r));
    return { success: true };
  };

  const requestPayment = ({ eventId, clientEmail, amount, requestedByRole, requestedByName }) => {
    const newBill = {
      id: `bill-${Date.now()}`,
      eventId,
      clientEmail: clientEmail.toLowerCase(),
      amount: parseFloat(amount) || 0,
      dueStatus: 'due',
      requestedByRole,
      requestedByName,
      timestamp: new Date().toISOString()
    };
    setBillingRequests(prev => [newBill, ...prev]);
    return { success: true, billing: newBill };
  };

  const payBillingRequest = (billingId) => {
    setBillingRequests(prev => prev.map(b => b.id === billingId ? { ...b, dueStatus: 'paid' } : b));
    return { success: true };
  };

  const addTeam = ({ name, managerId, memberIds = [] }) => {
    if (!name || !managerId) return { success: false, message: 'Team Name and Manager are required.' };
    const newTeam = {
      id: `team-${Date.now()}`,
      name,
      managerId,
      memberIds
    };
    setTeams(prev => [...prev, newTeam]);
    return { success: true, team: newTeam };
  };

  const deleteTeam = (teamId) => {
    setTeams(prev => prev.filter(t => t.id !== teamId));
    setEvents(prev => prev.map(e => e.teamId === teamId ? { ...e, teamId: '' } : e));
    return { success: true };
  };

  const updateTeam = (teamId, updatedFields) => {
    setTeams(prev => prev.map(t => t.id === teamId ? { ...t, ...updatedFields } : t));
    return { success: true };
  };

  const addInventoryItem = (item) => {
    const newItem = {
      ...item,
      id: 'inv-' + Date.now(),
      totalQty: parseInt(item.totalQty, 10) || 0,
      availableQty: parseInt(item.totalQty, 10) || 0,
      sku: item.sku || 'SKU-' + Date.now().toString().slice(-6).toUpperCase()
    };
    setInventory(prev => [...prev, newItem]);
    return { success: true };
  };

  const updateInventoryItem = (itemId, updatedFields) => {
    setInventory(prev => prev.map(item => {
      if (item.id === itemId) {
        const totalAllocated = allotments
          .filter(al => al.itemId === itemId)
          .reduce((sum, al) => sum + parseInt(al.qty || 0, 10), 0);
        const newTotal = parseInt(updatedFields.totalQty ?? item.totalQty, 10);
        return {
          ...item,
          ...updatedFields,
          totalQty: newTotal,
          availableQty: newTotal - totalAllocated
        };
      }
      return item;
    }));
    return { success: true };
  };

  const deleteInventoryItem = (itemId) => {
    setAllotments(prev => prev.filter(al => al.itemId !== itemId));
    setInventory(prev => prev.filter(item => item.id !== itemId));
    return { success: true };
  };

  const allotInventoryItem = (itemId, assignment) => {
    const item = inventory.find(i => i.id === itemId);
    if (!item) return { success: false, message: 'Item not found' };
    const qty = parseInt(assignment.qty, 10);
    if (qty > item.availableQty) {
      return { success: false, message: `Insufficient quantity available. Only ${item.availableQty} units left.` };
    }

    const newAllotment = {
      id: 'allot-' + Date.now(),
      itemId,
      itemName: item.name,
      assignedType: assignment.type,
      assignedToId: assignment.assignedToId,
      assignedToName: assignment.assignedToName,
      qty,
      date: assignment.date || new Date().toISOString().split('T')[0]
    };

    setAllotments(prev => [...prev, newAllotment]);
    setInventory(prev => prev.map(i => i.id === itemId ? { ...i, availableQty: i.availableQty - qty } : i));
    return { success: true };
  };

  const removeAllotment = (allotmentId) => {
    const allotment = allotments.find(al => al.id === allotmentId);
    if (!allotment) return { success: false, message: 'Allotment not found' };
    setAllotments(prev => prev.filter(al => al.id !== allotmentId));
    setInventory(prev => prev.map(i => i.id === allotment.itemId ? { ...i, availableQty: i.availableQty + allotment.qty } : i));
    return { success: true };
  };

  return (
    <EventContext.Provider value={{
      events,
      bookings,
      venues,
      expenses,
      requests,
      billingRequests,
      teams,
      inventory,
      allotments,
      addTeam,
      deleteTeam,
      updateTeam,
      addEvent,
      updateEvent,
      bookEvent,
      cancelBooking,
      deleteEvent,
      checkInAttendee,
      addExpense,
      removeExpense,
      checkScheduleConflict,
      getEventBookings,
      getUserBookings,
      addVenue,
      addClientRequest,
      updateRequestStatus,
      requestPayment,
      payBillingRequest,
      addInventoryItem,
      updateInventoryItem,
      deleteInventoryItem,
      allotInventoryItem,
      removeAllotment
    }}>
      {children}
    </EventContext.Provider>
  );
};
