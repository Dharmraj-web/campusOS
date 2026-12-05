package com.campusos.event.service;

import com.campusos.auth.entity.Role;
import com.campusos.auth.entity.User;
import com.campusos.auth.repository.UserRepository;
import com.campusos.common.exception.ResourceNotFoundException;
import com.campusos.department.entity.Department;
import com.campusos.department.repository.DepartmentRepository;
import com.campusos.event.dto.CreateEventRequest;
import com.campusos.event.dto.EventResponse;
import com.campusos.event.entity.CampusEvent;
import com.campusos.event.entity.EventCategory;
import com.campusos.event.repository.CampusEventRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Business logic for listing, posting, and deleting campus events and notices.
 */
@Service
public class EventService {

    private final CampusEventRepository eventRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;

    public EventService(
            CampusEventRepository eventRepository,
            DepartmentRepository departmentRepository,
            UserRepository userRepository
    ) {
        this.eventRepository = eventRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getEvents(EventCategory category, Long departmentId) {
        return eventRepository.findFiltered(category, departmentId).stream()
                .map(this::toEventResponse)
                .toList();
    }

    @Transactional
    public EventResponse createEvent(CreateEventRequest request, String userEmail) {
        User author = findUserByEmailOrThrow(userEmail);

        Department department = null;
        if (request.departmentId() != null) {
            department = departmentRepository.findById(request.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Department not found with id: " + request.departmentId()
                    ));
        }

        CampusEvent event = new CampusEvent();
        event.setTitle(request.title().trim());
        event.setDescription(request.description().trim());
        event.setCategory(request.category());
        event.setEventDate(request.eventDate());
        event.setLocation(
                request.location() != null && !request.location().isBlank()
                        ? request.location().trim()
                        : null
        );
        event.setDepartment(department);
        event.setCreatedBy(author);

        CampusEvent saved = eventRepository.save(event);
        return toEventResponse(saved);
    }

    @Transactional
    public void deleteEvent(Long eventId, String userEmail) {
        CampusEvent event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Event not found with id: " + eventId
                ));
        User caller = findUserByEmailOrThrow(userEmail);

        boolean isAdmin = caller.getRole() == Role.ADMIN;
        boolean isCreator = event.getCreatedBy().getId().equals(caller.getId());
        if (!isAdmin && !isCreator) {
            throw new AccessDeniedException("You do not have permission to delete this announcement");
        }

        eventRepository.delete(event);
    }

    private User findUserByEmailOrThrow(String email) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        return userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + normalizedEmail
                ));
    }

    private EventResponse toEventResponse(CampusEvent event) {
        Department department = event.getDepartment();
        User author = event.getCreatedBy();

        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getCategory().name(),
                event.getEventDate(),
                event.getLocation(),
                department != null ? department.getId() : null,
                department != null ? department.getName() : null,
                author.getId(),
                author.getFullName(),
                author.getRole().name(),
                event.getCreatedAt()
        );
    }
}
