package com.example.hashchain.model;

import java.io.Serializable;
import java.util.List;

public class Block implements Serializable {
    private String hash;
    private int index;
    private long timestamp;
    private String prevHash;
    private String merkleRoot;
    private List<Event> events;

    public Block() {
    }

    public Block(int index, long timestamp, String prevHash, String merkleRoot, List<Event> events, String hash) {
        this.index = index;
        this.timestamp = timestamp;
        this.prevHash = prevHash;
        this.merkleRoot = merkleRoot;
        this.events = events;
        this.hash = hash;
    }

    // Getters and Setters
    public int getIndex() {
        return index;
    }

    public void setIndex(int index) {
        this.index = index;
    }

    public long getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(long timestamp) {
        this.timestamp = timestamp;
    }

    public String getPrevHash() {
        return prevHash;
    }

    public void setPrevHash(String prevHash) {
        this.prevHash = prevHash;
    }

    public String getMerkleRoot() {
        return merkleRoot;
    }

    public void setMerkleRoot(String merkleRoot) {
        this.merkleRoot = merkleRoot;
    }

    public List<Event> getEvents() {
        return events;
    }

    public void setEvents(List<Event> events) {
        this.events = events;
    }

    public String getHash() {
        return hash;
    }

    public void setHash(String hash) {
        this.hash = hash;
    }
}
