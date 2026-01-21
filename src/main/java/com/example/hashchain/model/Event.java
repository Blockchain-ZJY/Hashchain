package com.example.hashchain.model;

import java.io.Serializable;

public class Event implements Serializable {
    private String eventId;
    private Object payload;
    private long timestamp;

    public Event() {
    }

    public Event(String eventId, Object payload, long timestamp) {
        this.eventId = eventId;
        this.payload = payload;
        this.timestamp = timestamp;
    }

    // Getters and Setters
    public String getEventId() {
        return eventId;
    }

    public void setEventId(String eventId) {
        this.eventId = eventId;
    }

    public Object getPayload() {
        return payload;
    }

    public void setPayload(Object payload) {
        this.payload = payload;
    }

    public long getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(long timestamp) {
        this.timestamp = timestamp;
    }
}
