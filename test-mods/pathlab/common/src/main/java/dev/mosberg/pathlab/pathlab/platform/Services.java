package dev.mosberg.pathlab.pathlab.platform;

import dev.mosberg.pathlab.pathlab.platform.services.IPlatformHelper;
import java.util.ServiceLoader;

/** Resolves loader-specific implementations declared in META-INF/services. */
public final class Services {
    public static final IPlatformHelper PLATFORM = load(IPlatformHelper.class);

    public static <T> T load(Class<T> type) {
        return ServiceLoader.load(type, Services.class.getClassLoader())
            .findFirst()
            .orElseThrow(() -> new IllegalStateException("No service implementation for " + type.getName()));
    }

    private Services() {}
}
