package com.quizbackend.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.slf4j.spi.LoggingEventBuilder;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Gives every request a fresh, server-generated UUID, returns it in {@code X-Request-Id}, puts it in the logging MDC for the rest of the request
 * (so every log line the request produces carries it) and writes ONE structured access-log line when the request is done.
 *
 * <p>The ID is {@link UUID#randomUUID()} (random, from a secure source, derived from nothing about the user, the session or the receipts). An
 * {@code X-Request-Id} sent BY the client is deliberately ignored: accepting it would let a caller forge or collide IDs and inject text into the
 * logs, and the client never needs to send one, so there is no new request header and no extra CORS preflight.
 *
 * <p><b>Order:</b> {@code HIGHEST_PRECEDENCE + 1}: after {@link SecurityHeadersFilter} ({@code HIGHEST_PRECEDENCE}, no tie to break) and BEFORE
 * the CORS filter ({@code + 5}), the response-policy guard and the size limit, so a preflight, an oversized request and a blocked response all
 * carry an ID and are logged. This mirrors Node, where the request context and the access log are installed first.
 *
 * <p><b>Log line</b> (same field names as the Node backend): {@code timestamp}, {@code level}, {@code message}, {@code requestId}, {@code method},
 * {@code route}, {@code status}, {@code durationMs}. The route is the matched TEMPLATE ({@link RouteTemplate}), never the raw URL. Nothing else
 * from the request or the response is read: no body, header, query string, credential, receipt or token. A successful health check is not
 * logged; a failed one is.
 *
 * <p><b>Cleanup:</b> the MDC is thread-local and servlet threads are pooled, so the ID is removed in a {@code finally} that also runs when the
 * chain throws (an exception that escapes the chain is logged as a 500 and rethrown unchanged).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
public class RequestLoggingFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-Id";
    public static final String MDC_REQUEST_ID = "requestId";

    /** The routine liveness probe: logged only when it fails. */
    private static final String HEALTH_ROUTE = "/api/health";

    private static final Logger ACCESS_LOG = LoggerFactory.getLogger("com.quizbackend.web.AccessLog");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String requestId = UUID.randomUUID().toString();
        MDC.put(MDC_REQUEST_ID, requestId);
        response.setHeader(REQUEST_ID_HEADER, requestId);
        long startedAt = System.nanoTime();
        boolean failed = false;
        try {
            filterChain.doFilter(request, response);
        } catch (IOException | ServletException | RuntimeException e) {
            failed = true;
            throw e;
        } finally {
            try {
                logCompleted(request, response, failed, startedAt);
            } finally {
                MDC.remove(MDC_REQUEST_ID);
            }
        }
    }

    private static void logCompleted(HttpServletRequest request, HttpServletResponse response, boolean failed, long startedAt) {
        int status = failed && response.getStatus() < 400 ? HttpServletResponse.SC_INTERNAL_SERVER_ERROR : response.getStatus();
        String route = RouteTemplate.of(request);
        if (HEALTH_ROUTE.equals(route) && status < 400) {
            return;
        }
        double durationMs = Math.round((System.nanoTime() - startedAt) / 100_000.0) / 10.0;
        String method = request.getMethod();
        LoggingEventBuilder event = status >= 500 ? ACCESS_LOG.atError() : status >= 400 ? ACCESS_LOG.atWarn() : ACCESS_LOG.atInfo();
        event.addKeyValue("method", method.length() > 16 ? method.substring(0, 16) : method)
                .addKeyValue("route", route)
                .addKeyValue("status", status)
                .addKeyValue("durationMs", durationMs)
                .log("request completed");
    }
}
