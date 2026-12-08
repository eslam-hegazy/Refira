package com.refira.dashboard.config;

import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.support.SimpleValueWrapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Collection;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lightweight, zero-overhead Spring Cache configuration (@EnableCaching).
 * Uses bounded, TTL-enforcing in-memory caches so RAM usage stays strictly capped
 * on low-resource Railway containers (512MB-1GB) with zero external Redis cost.
 */
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String CACHE_SETTINGS = "platformSettings";
    public static final String CACHE_PUBLIC_OFFERS = "publicOffers";
    public static final String CACHE_PUBLIC_CLINICS = "publicClinics";
    public static final String CACHE_PUBLIC_CONFIG = "publicConfig";
    public static final String CACHE_ANALYTICS = "analytics";
    public static final String CACHE_BLOGGER_CLINIC = "bloggerClinicProfile";

    @Bean
    public CacheManager cacheManager() {
        Map<String, Cache> caches = new ConcurrentHashMap<>();
        caches.put(CACHE_SETTINGS, new BoundedTtlCache(CACHE_SETTINGS, 300_000L, 50));
        caches.put(CACHE_PUBLIC_OFFERS, new BoundedTtlCache(CACHE_PUBLIC_OFFERS, 300_000L, 500));
        caches.put(CACHE_PUBLIC_CLINICS, new BoundedTtlCache(CACHE_PUBLIC_CLINICS, 300_000L, 300));
        caches.put(CACHE_PUBLIC_CONFIG, new BoundedTtlCache(CACHE_PUBLIC_CONFIG, 120_000L, 10));
        caches.put(CACHE_ANALYTICS, new BoundedTtlCache(CACHE_ANALYTICS, 25_000L, 300));
        caches.put(CACHE_BLOGGER_CLINIC, new BoundedTtlCache(CACHE_BLOGGER_CLINIC, 120_000L, 300));

        return new CacheManager() {
            @Override
            public Cache getCache(String name) {
                return caches.computeIfAbsent(name, n -> new BoundedTtlCache(n, 60_000L, 200));
            }

            @Override
            public Collection<String> getCacheNames() {
                return caches.keySet();
            }
        };
    }

    /** Thread-safe, bounded-size, TTL-evicting Spring Cache implementation. */
    static final class BoundedTtlCache implements Cache {
        private record Entry(Object value, long expiresAt) {
            boolean expired() { return System.currentTimeMillis() >= expiresAt; }
        }

        private final String name;
        private final long ttlMillis;
        private final int maxSize;
        private final ConcurrentHashMap<Object, Entry> store = new ConcurrentHashMap<>();

        BoundedTtlCache(String name, long ttlMillis, int maxSize) {
            this.name = name;
            this.ttlMillis = ttlMillis;
            this.maxSize = maxSize;
        }

        @Override
        public String getName() { return name; }

        @Override
        public Object getNativeCache() { return store; }

        @Override
        public ValueWrapper get(Object key) {
            Entry e = store.get(key);
            if (e == null) return null;
            if (e.expired()) {
                store.remove(key, e);
                return null;
            }
            return new SimpleValueWrapper(e.value());
        }

        @Override
        @SuppressWarnings("unchecked")
        public <T> T get(Object key, Class<T> type) {
            ValueWrapper w = get(key);
            return w != null ? (T) w.get() : null;
        }

        @Override
        @SuppressWarnings("unchecked")
        public <T> T get(Object key, Callable<T> valueLoader) {
            ValueWrapper existing = get(key);
            if (existing != null) return (T) existing.get();
            try {
                T val = valueLoader.call();
                put(key, val);
                return val;
            } catch (Exception ex) {
                throw new ValueRetrievalException(key, valueLoader, ex);
            }
        }

        @Override
        public void put(Object key, Object value) {
            if (store.size() >= maxSize) {
                // Evict expired first; if still at capacity, clear to guarantee strict RAM bound
                long now = System.currentTimeMillis();
                store.entrySet().removeIf(e -> now >= e.getValue().expiresAt());
                if (store.size() >= maxSize) {
                    store.clear();
                }
            }
            store.put(key, new Entry(value, System.currentTimeMillis() + ttlMillis));
        }

        @Override
        public void evict(Object key) {
            store.remove(key);
        }

        @Override
        public void clear() {
            store.clear();
        }
    }
}
